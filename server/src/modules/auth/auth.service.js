// Auth ka business logic: register (org + owner), login, refresh (rotation + reuse detection), logout, me.

import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { createAccessToken, createRefreshToken, hashToken } from '../../utils/tokens.js';
import { recordAudit } from '../audit/audit.service.js';
import { createOrganization } from '../organizations/organization.service.js';
import { User } from '../users/user.model.js';
import { RefreshToken } from './refreshToken.model.js';
import { runInTransaction } from '../../utils/transaction.js';
import { permissions } from '../../config/permissions.js';
import { Organization } from '../organizations/organization.model.js';

const INVALID_REFRESH = 'Invalid or expired refresh token';
// User na milne par bhi argon2 verify chalta hai, taake response ka time user ke hone/na hone ka pata na de.
const DUMMY_HASH = await hashPassword('timing-equalizer-not-a-real-password');

function publicUser(user) {
  return { id: user.id, orgId: user.orgId.toString(), name: user.name, email: user.email, role: user.role };
}

// familyId nahi diya (login/register) to nayi family shuru hoti hai; rotate par wahi family chalti hai.
async function issueTokens(user, familyId = new Types.ObjectId()) {
  const refreshToken = createRefreshToken();
  await RefreshToken.create({
    userId: user._id,
    orgId: user.orgId,
    familyId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
  });
  return { accessToken: createAccessToken(user), refreshToken, user: publicUser(user) };
}

// Is family ke saare active tokens band. Agar kuch band hua to audit (sirf asli reuse par).
async function revokeFamily(token) {
  const { modifiedCount } = await RefreshToken.updateMany(
    { familyId: token.familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  if (modifiedCount > 0) {
    await recordAudit({
      orgId: token.orgId,
      userId: token.userId,
      action: 'auth.refresh_reuse_detected',
      entity: 'User',
      entityId: token.userId,
    });
  }
}

export async function register(data) {
  const slug = `${
    data.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'org'
  }-${randomBytes(3).toString('hex')}`;
  const passwordHash = await hashPassword(data.password); // slow kaam transaction se bahar
  let user;
  try {
    // Organization + owner + audit ek transaction mein: kuch fail ho to sab rollback.
    user = await runInTransaction(async (session) => {
      const organization = await createOrganization({ name: data.organizationName, slug }, session);
      const [owner] = await User.create(
        [
          {
            orgId: organization._id,
            name: data.name,
            email: data.email.toLowerCase(),
            passwordHash,
            role: 'owner',
          },
        ],
        { session },
      );
      await recordAudit({
        orgId: organization._id,
        userId: owner._id,
        action: 'auth.register',
        entity: 'Organization',
        entityId: organization._id,
        session,
      });
      return owner;
    });
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'Unable to register with these details');
    throw error;
  }
  return issueTokens(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const passwordOk = await verifyPassword(user?.passwordHash ?? DUMMY_HASH, password);
  const valid = user && user.isActive && passwordOk;
  if (!valid) {
    // Unknown email par audit nahi (orgId maloom nahi); known user ka failed attempt log hota hai.
    if (user) {
      await recordAudit({
        orgId: user.orgId,
        userId: user._id,
        action: 'auth.login_failed',
        entity: 'User',
        entityId: user._id,
      });
    }
    throw new AppError(401, 'Invalid email or password');
  }
  await recordAudit({ orgId: user.orgId, userId: user._id, action: 'auth.login', entity: 'User', entityId: user._id });
  return issueTokens(user);
}

export async function refresh(rawToken) {
  const existing = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });
  if (!existing) throw new AppError(401, INVALID_REFRESH);

  // Pehle se use/revoke ho chuka token wapas aaya = reuse. Poori family band.
  if (existing.revokedAt) {
    await revokeFamily(existing);
    throw new AppError(401, INVALID_REFRESH);
  }
  if (existing.expiresAt <= new Date()) throw new AppError(401, INVALID_REFRESH);

  // Atomic claim: do parallel requests mein sirf ek jeetegi, doosri reuse samjhi jayegi.
  const claimed = await RefreshToken.findOneAndUpdate(
    { _id: existing._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  if (!claimed) {
    await revokeFamily(existing);
    throw new AppError(401, INVALID_REFRESH);
  }

  const user = await User.findOne({ _id: existing.userId, orgId: existing.orgId, isActive: true });
  if (!user) throw new AppError(401, 'Account is unavailable');
  return issueTokens(user, existing.familyId);
}

// Logout = is login ki poori family band (is device ka session khatam).
export async function logout(rawToken) {
  const token = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });
  if (!token) return;
  await RefreshToken.updateMany({ familyId: token.familyId, revokedAt: null }, { $set: { revokedAt: new Date() } });
  await recordAudit({
    orgId: token.orgId,
    userId: token.userId,
    action: 'auth.logout',
    entity: 'User',
    entityId: token.userId,
  });
}

// GET /auth/me: frontend ko login ke baad aur page refresh par user + org + permissions chahiye.
// permissions: owner ke liye ['*'] (sab kuch), baqi roles ke liye explicit list.
export async function getMe(userId, orgId, role) {
  const [user, organization] = await Promise.all([
    User.findOne({ _id: userId, orgId }).lean(),
    Organization.findById(orgId).lean(),
  ]);
  if (!user || !organization) throw new AppError(404, 'Account not found');
  return {
    user: { id: user._id.toString(), orgId: orgId.toString(), name: user.name, email: user.email, role },
    organization: { id: organization._id.toString(), name: organization.name, slug: organization.slug },
    permissions: permissions[role] ?? [],
  };
}

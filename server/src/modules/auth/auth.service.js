// Auth ka business logic: OTP register (org + owner), login, refresh (rotation + reuse detection), logout, me.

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
import { sendVerificationOtp } from '../../utils/mailer.js';
import {
  OTP_MAX_ATTEMPTS,
  OTP_MAX_SENDS_PER_HOUR,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
  generateOtp,
  hashOtp,
  otpMatches,
} from '../../utils/otp.js';
import { PendingRegistration } from './pendingRegistration.model.js';
import { permissions } from '../../config/permissions.js';
import { Organization } from '../organizations/organization.model.js';
import { resolveSettings } from '../../utils/orgSettings.js';
import { resolveRegion } from '../../config/countries.js';

const INVALID_REFRESH = 'Invalid or expired refresh token';
// User na milne par bhi argon2 verify chalta hai, taake response ka time user ke hone/na hone ka pata na de.
const DUMMY_HASH = await hashPassword('timing-equalizer-not-a-real-password');

function publicUser(user) {
  return {
    id: user.id,
    orgId: user.orgId.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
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
  return {
    accessToken: createAccessToken(user),
    refreshToken,
    user: publicUser(user),
  };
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

// Organization + owner + audit banata hai (ek transaction) aur login session deta hai.
// Sirf OTP verify ke baad chalta hai: passwordHash pehle se bana hota hai (pending registration mein rakha tha).
async function createAccount({ organizationName, name, email, passwordHash, country, timezone }) {
  const slug = `${
    organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'org'
  }-${randomBytes(3).toString('hex')}`;
  let user;
  try {
    // Organization + owner + audit ek transaction mein: kuch fail ho to sab rollback.
    user = await runInTransaction(async (session) => {
      const region = resolveRegion(country ?? 'PK', timezone) ?? resolveRegion('PK');
      const organization = await createOrganization({ name: organizationName, slug, ...region }, session);
      const [owner] = await User.create(
        [
          {
            orgId: organization._id,
            name,
            email: email.toLowerCase(),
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
    if (error.code === 11000) throw new AppError(409, 'An account with this email already exists');
    throw error;
  }
  return issueTokens(user);
}

// ---------------------------------------------------------------------------------------------------------------
// OTP registration: start -> (email par 4 digit code) -> verify -> account + login
// ---------------------------------------------------------------------------------------------------------------

const OTP_INFO = {
  expiresInSeconds: OTP_TTL_SECONDS,
  resendAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS,
};
const secondsSince = (date) => (Date.now() - date.getTime()) / 1000;

// Naya OTP banao, pending row mein hash rakho aur email bhejo. `pending` mojood row ho to usay update karta hai.
async function issueOtp(pending, { name, email }) {
  const otp = generateOtp();
  const now = new Date();
  pending.otpHash = hashOtp(email, otp);
  pending.otpExpiresAt = new Date(now.getTime() + OTP_TTL_SECONDS * 1000);
  pending.attempts = 0;
  pending.lastSentAt = now;
  pending.expireAt = new Date(now.getTime() + 60 * 60 * 1000); // pending row 1 ghante baad khud ghayab
  await pending.save();
  await sendVerificationOtp({
    to: email,
    name,
    otp,
    expiresInMinutes: OTP_TTL_SECONDS / 60,
  });
}

// Cooldown aur ghante ki limit. Nakaam to 429 (retryAfter ke saath).
function assertCanSend(pending) {
  const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSince(pending.lastSentAt));
  if (wait > 0) {
    throw new AppError(429, `Please wait ${wait} seconds before requesting another code`, { retryAfterSeconds: wait });
  }
  if (secondsSince(pending.sendWindowStart) >= 3600) {
    pending.sendCount = 0;
    pending.sendWindowStart = new Date();
  }
  if (pending.sendCount >= OTP_MAX_SENDS_PER_HOUR) {
    throw new AppError(429, 'Too many codes requested. Please try again in an hour.');
  }
  pending.sendCount += 1;
}

// Step 1: form ki details lo, password hash karke pending mein rakho, email par OTP bhejo. Account abhi nahi banta.
export async function startRegistration({ organizationName, name, email, password, country, timezone }) {
  email = email.toLowerCase();
  const region = resolveRegion(country, timezone); // dobara check: schema ke baad bhi server par bharosa
  if (!region) throw new AppError(400, 'Invalid country or time zone');
  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists. Try signing in instead.');
  }
  const passwordHash = await hashPassword(password);
  let pending = await PendingRegistration.findOne({ email });
  if (pending) {
    assertCanSend(pending);
    Object.assign(pending, { organizationName, name, passwordHash, country: region.country, timezone: region.timezone }); // user ne details badli ho sakti hain
  } else {
    const now = new Date();
    pending = new PendingRegistration({
      email,
      organizationName,
      name,
      passwordHash,
      otpExpiresAt: now,
      lastSentAt: now,
      sendWindowStart: now,
      expireAt: now,
      country: region.country,
      timezone: region.timezone,
    });
  }
  await issueOtp(pending, { name, email });
  return { email, ...OTP_INFO };
}

// Naya code (details dobara likhne ki zaroorat nahi).
export async function resendRegistrationOtp({ email }) {
  email = email.toLowerCase();
  const pending = await PendingRegistration.findOne({ email });
  if (!pending) throw new AppError(400, 'This registration has expired. Please start again.');
  assertCanSend(pending);
  await issueOtp(pending, { name: pending.name, email });
  return { email, ...OTP_INFO };
}

// Step 2: OTP check. Sahi ho to account banta hai aur user login ho jata hai (register wala hi jawab).
export async function verifyRegistration({ email, otp }) {
  email = email.toLowerCase();
  // Pehle attempt gino (atomic): parallel requests se 5 se zyada koshishen nahi ho sakti.
  const pending = await PendingRegistration.findOneAndUpdate(
    { email, otpHash: { $ne: null }, attempts: { $lt: OTP_MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { new: true },
  );
  if (!pending) {
    const locked = await PendingRegistration.exists({ email });
    throw new AppError(
      400,
      locked ? 'Too many incorrect attempts. Please request a new code.' : 'This code is invalid or has expired.',
    );
  }
  if (pending.otpExpiresAt <= new Date()) {
    throw new AppError(400, 'This code has expired. Please request a new one.');
  }
  if (!otpMatches(email, otp, pending.otpHash)) {
    // Aakhri ghalat koshish: code band kar do
    if (pending.attempts >= OTP_MAX_ATTEMPTS) {
      await PendingRegistration.updateOne({ _id: pending._id }, { $set: { otpHash: null } });
      throw new AppError(400, 'Too many incorrect attempts. Please request a new code.');
    }
    throw new AppError(400, `Incorrect code. ${OTP_MAX_ATTEMPTS - pending.attempts} attempts left.`);
  }
  // Ek hi dafa istemal: row atomic delete (do requests mein sirf ek jeetegi)
  const consumed = await PendingRegistration.findOneAndDelete({
    _id: pending._id,
    otpHash: pending.otpHash,
  });
  if (!consumed) throw new AppError(400, 'This code is invalid or has expired.');
  return createAccount({
    organizationName: consumed.organizationName,
    name: consumed.name,
    email,
    passwordHash: consumed.passwordHash,
    country: consumed.country,
    timezone: consumed.timezone,
  });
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
  await recordAudit({
    orgId: user.orgId,
    userId: user._id,
    action: 'auth.login',
    entity: 'User',
    entityId: user._id,
  });
  return issueTokens(user);
}

export async function refresh(rawToken) {
  const existing = await RefreshToken.findOne({
    tokenHash: hashToken(rawToken),
  });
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

  const user = await User.findOne({
    _id: existing.userId,
    orgId: existing.orgId,
    isActive: true,
  });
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
    user: {
      id: user._id.toString(),
      orgId: orgId.toString(),
      name: user.name,
      email: user.email,
      role,
    },
    organization: {
      id: organization._id.toString(),
      name: organization.name,
      slug: organization.slug,
      ...resolveSettings(organization), // timezone, currency, locale: frontend ki paise ki shakal in se
    },
    permissions: permissions[role] ?? [],
  };
}

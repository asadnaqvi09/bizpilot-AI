// User management + role rules (owner/admin ko sirf owner manage kar sakta hai). Password/deactivate par sessions revoke.

import { AppError } from '../../utils/AppError.js';
import { hashPassword } from '../../utils/password.js';
import { User } from './user.model.js';
import { createCrudService } from '../common/crudService.js';
import { RefreshToken } from '../auth/refreshToken.model.js';

const service = createCrudService(User, { searchFields: ['name', 'email'] });
// In roles ko sirf owner assign/manage kar sakta hai.
const privilegedRoles = ['owner', 'admin'];

// Is user ke saare refresh tokens band = har device se logout.
function revokeSessions(userId) {
  return RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

function assertRoleAssignment(actorRole, targetRole) {
  if (privilegedRoles.includes(targetRole) && actorRole !== 'owner') {
    throw new AppError(403, 'Only an owner can assign owner or admin roles');
  }
}

export const userService = {
  list: service.list,
  async get(orgId, id) {
    const user = await User.findOne({ _id: id, orgId }).select('-passwordHash').lean();
    if (!user) throw new AppError(404, 'Record not found');
    return user;
  },
  async create(orgId, data, actorRole) {
    assertRoleAssignment(actorRole, data.role ?? 'staff');
    const { password, ...fields } = data;
    const user = await User.create({
      ...fields,
      passwordHash: await hashPassword(password),
      orgId,
    });
    user.passwordHash = undefined;
    return user;
  },
  async update(orgId, id, data, actorRole) {
    const current = await User.findOne({ _id: id, orgId });
    if (!current) throw new AppError(404, 'Record not found');
    if (privilegedRoles.includes(current.role) && actorRole !== 'owner') {
      throw new AppError(403, 'Only an owner can manage owner or admin accounts');
    }
    if (current.role === 'owner' && ((data.role && data.role !== 'owner') || data.isActive === false)) {
      throw new AppError(400, 'The owner account cannot be demoted or deactivated');
    }
    if (data.role) assertRoleAssignment(actorRole, data.role);
    const { password, ...fields } = data;
    if (password) fields.passwordHash = await hashPassword(password);
    Object.assign(current, fields);
    await current.save();
    if (password || data.isActive === false) await revokeSessions(current._id);
    current.passwordHash = undefined;
    return current;
  },
  async remove(orgId, id, actorId, actorRole) {
    const user = await User.findOne({ _id: id, orgId });
    if (!user) throw new AppError(404, 'Record not found');
    if (privilegedRoles.includes(user.role) && actorRole !== 'owner') {
      throw new AppError(403, 'Only an owner can delete an admin account');
    }
    if (user.role === 'owner') throw new AppError(400, 'The owner account cannot be deleted');
    if (user.id === actorId) throw new AppError(400, 'You cannot delete your own account');
    // Hard delete nahi: audit logs aur createdBy ke references bachane ke liye account deactivate hota hai.
    user.isActive = false;
    await user.save();
    await revokeSessions(user._id);
  },
};

// recordAudit = 'kis ne kya kiya' ki row likhta hai (transaction mein session ke saath). listAuditLogs = GET /audit.

import { getPagination } from '../../utils/pagination.js';
import { AuditLog } from './auditLog.model.js';

export function recordAudit({ orgId, userId, action, entity, entityId, metadata, session }) {
  return AuditLog.create([{ orgId, userId, action, entity, entityId, metadata }], { session });
}

export async function listAuditLogs(orgId, query) {
  const { page, limit, skip } = getPagination(query);
  const [data, total] = await Promise.all([
    AuditLog.find({ orgId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email') // UI mein id ki jagah kis ne kiya (naam) dikhane ke liye
      .lean(),
    AuditLog.countDocuments({ orgId }),
  ]);
  return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

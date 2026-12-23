// GET /audit ka handler: sirf apni organization ki logs.
import { listAuditLogs } from './audit.service.js';

export const auditController = {
  list: async (req, res) => res.json(await listAuditLogs(req.auth.orgId, req.validated.query)),
};

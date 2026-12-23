import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { listAuditLogs } from './audit.service.js';
import { z } from 'zod';

const router = Router();
const querySchema = z.object({ query: z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
}).default({}) });
router.get('/', authenticate, requirePermission('audit:read'), validate(querySchema), async (req, res) => {
  res.json(await listAuditLogs(req.auth.orgId, req.validated.query));
});
export default router;

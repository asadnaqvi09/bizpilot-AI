// /audit: sirf 'audit:read' wale (owner, admin) logs dekh sakte hain.
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { auditController } from './audit.controller.js';
import { auditSchema } from './audit.schema.js';

const router = Router();
router.get('/', authenticate, requirePermission('audit:read'), validate(auditSchema.list), auditController.list);

export default router;

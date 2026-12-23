// /organizations: read sab roles, naam badalna sirf owner.

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { organizationController } from './organization.controller.js';
import { organizationSchema } from './organization.schema.js';

const router = Router();
router.use(authenticate);
router.get('/', requirePermission('organization:read'), organizationController.get);
router.patch(
  '/',
  requirePermission('organization:write'),
  validate(organizationSchema.update),
  organizationController.update,
);

export default router;

// /forecast: sirf 'forecast:read' wale (owner, admin, manager).

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { reportRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { forecastController } from './forecast.controller.js';
import { forecastSchema } from './forecast.schema.js';

const router = Router();
router.get(
  '/',
  authenticate,
  requirePermission('forecast:read'),
  reportRateLimiter,
  validate(forecastSchema.query),
  forecastController.get,
);

export default router;

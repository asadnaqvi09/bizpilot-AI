// /anomalies: dekhne ke liye 'anomaly:read', badalne/scan ke liye 'anomaly:write' (owner, admin, manager).

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { anomalyScanRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { anomalyController } from './anomaly.controller.js';
import { anomalySchema } from './anomaly.schema.js';

const router = Router();
router.use(authenticate);
router.get('/', requirePermission('anomaly:read'), validate(anomalySchema.list), anomalyController.list);
router.get('/summary', requirePermission('anomaly:read'), anomalyController.summary);
router.post('/scan', requirePermission('anomaly:write'), anomalyScanRateLimiter, anomalyController.scan);
router.patch('/:id', requirePermission('anomaly:write'), validate(anomalySchema.update), anomalyController.update);

export default router;

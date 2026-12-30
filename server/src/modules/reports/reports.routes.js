// /reports: sirf 'report:read' (owner, admin, manager). Staff ko cost/profit nahi dikhta.

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { reportRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { reportsController } from './reports.controller.js';
import { reportSchema } from './reports.schema.js';

const router = Router();
router.use(authenticate, requirePermission('report:read'), reportRateLimiter);

router.get('/overview', validate(reportSchema.range), reportsController.overview);
router.get('/sales-trend', validate(reportSchema.range), reportsController.salesTrend);
router.get('/top-products', validate(reportSchema.topProducts), reportsController.topProducts);
router.get('/categories', validate(reportSchema.range), reportsController.categories);
router.get('/customers', validate(reportSchema.range), reportsController.customers);
router.get('/stock', reportsController.stock);
router.get('/export', validate(reportSchema.export), reportsController.export);

export default router;

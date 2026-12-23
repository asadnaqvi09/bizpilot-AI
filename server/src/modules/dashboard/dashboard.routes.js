// /dashboard: sirf 'dashboard:read' permission wala dekh sakta hai.

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { dashboardController } from './dashboard.controller.js';

const router = Router();
router.get('/', authenticate, requirePermission('dashboard:read'), dashboardController.get);
export default router;

// /inventory: GET (movements list), POST /adjustments (manual stock adjustment).

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { inventoryController } from './inventory.controller.js';
import { adjustStockSchema, movementListSchema } from './inventory.schema.js';

const router = Router();
router.use(authenticate);
router.get('/', requirePermission('inventory:read'), validate(movementListSchema), inventoryController.list);
router.post(
  '/adjustments',
  requirePermission('inventory:write'),
  validate(adjustStockSchema),
  inventoryController.adjust,
);
export default router;

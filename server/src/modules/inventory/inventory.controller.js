// Inventory HTTP layer: manual adjustment aur movements ki list.

import * as inventoryService from './inventory.service.js';

export const inventoryController = {
  adjust: async (req, res) =>
    res.json(
      await inventoryService.adjustStockManual({
        orgId: req.auth.orgId,
        productId: req.validated.body.productId,
        quantityChange: req.validated.body.quantityChange,
        reason: req.validated.body.reason,
        referenceId: req.validated.body.referenceId,
        userId: req.auth.userId,
      }),
    ),
  list: async (req, res) => res.json(await inventoryService.listMovements(req.auth.orgId, req.validated.query)),
};

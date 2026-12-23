// Purchases controller: list/get generic, create/update custom (status badalne ke liye 'purchase:cancel' chahiye).

import { assertPermission } from '../../middleware/authorize.js';
import { createCrudController } from '../common/crudController.js';
import { purchasesService } from './purchases.service.js';

const crud = createCrudController(purchasesService);
export const purchasesController = {
  ...crud,
  create: async (req, res) =>
    res.status(201).json({
      data: await purchasesService.create(req.auth.orgId, req.validated.body, req.auth.userId),
    }),
  update: async (req, res) => {
    // Status badalna (cancel/reinstate) ke liye alag permission.
    if (req.validated.body.status) assertPermission(req, 'purchase:cancel');
    res.json({
      data: await purchasesService.update(req.auth.orgId, req.validated.params.id, req.validated.body, req.auth.userId),
    });
  },
};

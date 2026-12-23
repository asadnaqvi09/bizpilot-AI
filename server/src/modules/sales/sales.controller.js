// Sales controller: list/get generic, create/update custom (status badalne ke liye 'sale:void' chahiye).

import { assertPermission } from '../../middleware/authorize.js';
import { createCrudController } from '../common/crudController.js';
import { salesService } from './sales.service.js';

const crud = createCrudController(salesService);
export const salesController = {
  ...crud,
  create: async (req, res) =>
    res.status(201).json({
      data: await salesService.create(req.auth.orgId, req.validated.body, req.auth.userId),
    }),
  update: async (req, res) => {
    // Notes badalna sale:write se hota hai, lekin status badalna (void/restore) ke liye alag permission.
    if (req.validated.body.status) assertPermission(req, 'sale:void');
    res.json({
      data: await salesService.update(req.auth.orgId, req.validated.params.id, req.validated.body, req.auth.userId),
    });
  },
};

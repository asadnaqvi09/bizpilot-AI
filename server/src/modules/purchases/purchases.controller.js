import { createCrudController } from '../common/crudController.js';
import { purchasesService } from './purchases.service.js';

const crud = createCrudController(purchasesService);
export const purchasesController = {
  ...crud,
  create: async (req, res) => res.status(201).json({
    data: await purchasesService.create(req.auth.orgId, req.validated.body, req.auth.userId),
  }),
  update: async (req, res) => res.json({
    data: await purchasesService.update(
      req.auth.orgId, req.validated.params.id, req.validated.body, req.auth.userId,
    ),
  }),
};

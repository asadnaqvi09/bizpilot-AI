import { createCrudController } from '../common/crudController.js';
import { salesService } from './sales.service.js';

const crud = createCrudController(salesService);
export const salesController = {
  ...crud,
  create: async (req, res) => res.status(201).json({
    data: await salesService.create(req.auth.orgId, req.validated.body, req.auth.userId),
  }),
  update: async (req, res) => res.json({
    data: await salesService.update(
      req.auth.orgId, req.validated.params.id, req.validated.body, req.auth.userId,
    ),
  }),
};

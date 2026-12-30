// Sales controller: list/get generic, create/update custom (status badalne ke liye 'sale:void' chahiye).
// Items mein cost ka snapshot (costPrice) hota hai: wo sirf 'report:read' wale ko jata hai, baqi (jaise staff) ko nahi.

import { hasPermission } from '../../config/permissions.js';
import { assertPermission } from '../../middleware/authorize.js';
import { createCrudController } from '../common/crudController.js';
import { salesService } from './sales.service.js';

// Cost wali fields hata deta hai (sale ek Mongoose doc ho ya lean object, dono chalte hain)
function hideCosts(req, sale) {
  if (!sale || hasPermission(req.auth.role, 'report:read')) return sale;
  const plain = typeof sale.toObject === 'function' ? sale.toObject() : sale;
  const items = plain.items?.map((item) => {
    const copy = { ...item };
    delete copy.costPrice;
    delete copy.costEstimated;
    return copy;
  });
  return { ...plain, items };
}

const crud = createCrudController(salesService);
export const salesController = {
  list: async (req, res) => {
    const result = await salesService.list(req.auth.orgId, req.validated.query);
    res.json({ ...result, data: result.data.map((sale) => hideCosts(req, sale)) });
  },
  get: async (req, res) => {
    const sale = await salesService.get(req.auth.orgId, req.validated.params.id);
    res.json({ data: hideCosts(req, sale) });
  },
  remove: crud.remove,
  create: async (req, res) => {
    const sale = await salesService.create(req.auth.orgId, req.validated.body, req.auth.userId);
    res.status(201).json({ data: hideCosts(req, sale) });
  },
  update: async (req, res) => {
    // Notes badalna sale:write se hota hai, lekin status badalna (void/restore) ke liye alag permission.
    if (req.validated.body.status) assertPermission(req, 'sale:void');
    const sale = await salesService.update(req.auth.orgId, req.validated.params.id, req.validated.body, req.auth.userId);
    res.json({ data: hideCosts(req, sale) });
  },
};

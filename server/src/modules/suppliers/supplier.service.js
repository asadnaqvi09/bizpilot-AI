// Supplier CRUD. Jis supplier ki purchase ho chuki ho wo delete nahi hota.

import { AppError } from '../../utils/AppError.js';
import { createCrudService } from '../common/crudService.js';
import { Purchase } from '../purchases/purchase.model.js';
import { Supplier } from './supplier.model.js';

const service = createCrudService(Supplier, { searchFields: ['name', 'email', 'phone'] });

export const supplierService = {
  ...service,
  async remove(orgId, id) {
    if (await Purchase.exists({ orgId, supplierId: id })) {
      throw new AppError(409, 'Supplier has purchases and cannot be deleted');
    }
    return service.remove(orgId, id);
  },
};

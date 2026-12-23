// Customer CRUD. Jis customer ki sale ho chuki ho wo delete nahi hota.

import { AppError } from '../../utils/AppError.js';
import { createCrudService } from '../common/crudService.js';
import { Sale } from '../sales/sale.model.js';
import { Customer } from './customer.model.js';

const service = createCrudService(Customer, { searchFields: ['name', 'email', 'phone'] });

export const customerService = {
  ...service,
  async remove(orgId, id) {
    if (await Sale.exists({ orgId, customerId: id })) {
      throw new AppError(409, 'Customer has sales and cannot be deleted');
    }
    return service.remove(orgId, id);
  },
};

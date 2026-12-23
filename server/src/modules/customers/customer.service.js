import { createCrudService } from '../common/crudService.js';
import { Customer } from './customer.model.js';

export const customerService = createCrudService(Customer);

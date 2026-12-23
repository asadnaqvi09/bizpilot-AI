import { createCrudService } from '../common/crudService.js';
import { Supplier } from './supplier.model.js';

export const supplierService = createCrudService(Supplier);

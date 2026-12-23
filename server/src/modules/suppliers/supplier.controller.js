import { createCrudController } from '../common/crudController.js';
import { supplierService } from './supplier.service.js';

export const supplierController = createCrudController(supplierService, 'Supplier');

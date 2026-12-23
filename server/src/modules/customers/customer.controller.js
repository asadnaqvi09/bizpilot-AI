import { createCrudController } from '../common/crudController.js';
import { customerService } from './customer.service.js';

export const customerController = createCrudController(customerService, 'Customer');

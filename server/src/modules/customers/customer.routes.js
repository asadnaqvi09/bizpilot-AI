// /customers: standard CRUD routes (permission 'customer:*').

import { createCrudRouter } from '../common/crudRoutes.js';
import { customerController } from './customer.controller.js';
import { customerSchema } from './customer.schema.js';

export default createCrudRouter({ controller: customerController, schema: customerSchema, permission: 'customer' });

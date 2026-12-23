// /suppliers: standard CRUD routes (permission 'supplier:*').

import { createCrudRouter } from '../common/crudRoutes.js';
import { supplierController } from './supplier.controller.js';
import { supplierSchema } from './supplier.schema.js';

export default createCrudRouter({ controller: supplierController, schema: supplierSchema, permission: 'supplier' });

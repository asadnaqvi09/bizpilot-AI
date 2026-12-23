// /purchases: standard routes (permission 'purchase:*'). DELETE service 409 deta hai: purchase cancel hoti hai.

import { createCrudRouter } from '../common/crudRoutes.js';
import { purchasesController } from './purchases.controller.js';
import { purchaseSchema } from './purchases.schema.js';

export default createCrudRouter({ controller: purchasesController, schema: purchaseSchema, permission: 'purchase' });

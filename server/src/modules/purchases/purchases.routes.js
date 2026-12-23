import { createCrudRouter } from '../common/crudRoutes.js';
import { purchasesController } from './purchases.controller.js';
import { purchaseSchema } from './purchases.schema.js';

export default createCrudRouter({ controller: purchasesController, schema: purchaseSchema, permission: 'purchase' });

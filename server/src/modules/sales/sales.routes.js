// /sales: standard routes (permission 'sale:*'). DELETE service 409 deta hai: sale void hoti hai, delete nahi.

import { createCrudRouter } from '../common/crudRoutes.js';
import { salesController } from './sales.controller.js';
import { saleSchema } from './sales.schema.js';

export default createCrudRouter({ controller: salesController, schema: saleSchema, permission: 'sale' });

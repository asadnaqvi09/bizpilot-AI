// /products: standard CRUD routes (permission 'product:*'), list mein search aur filters.

import { createCrudRouter } from '../common/crudRoutes.js';
import { productController } from './product.controller.js';
import { productSchema } from './product.schema.js';

export default createCrudRouter({ controller: productController, schema: productSchema, permission: 'product' });

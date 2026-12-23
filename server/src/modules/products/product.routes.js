import { createCrudRouter } from '../common/crudRoutes.js';
import { productController } from './product.controller.js';
import { productSchema } from './product.schema.js';

export default createCrudRouter({ controller: productController, schema: productSchema, permission: 'product' });

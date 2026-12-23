// Product controller = generic CRUD controller + audit.

import { createCrudController } from '../common/crudController.js';
import { productService } from './product.service.js';

export const productController = createCrudController(productService, 'Product');

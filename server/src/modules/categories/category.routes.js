// /categories: standard CRUD routes (permission 'category:*').

import { createCrudRouter } from '../common/crudRoutes.js';
import { categoryController } from './category.controller.js';
import { categorySchema } from './category.schema.js';

export default createCrudRouter({ controller: categoryController, schema: categorySchema, permission: 'category' });

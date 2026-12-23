// Category controller = generic CRUD controller + audit.

import { createCrudController } from '../common/crudController.js';
import { categoryService } from './category.service.js';

export const categoryController = createCrudController(categoryService, 'Category');

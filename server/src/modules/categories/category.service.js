import { createCrudService } from '../common/crudService.js';
import { Category } from './category.model.js';

export const categoryService = createCrudService(Category);

import { createCrudService } from '../common/crudService.js';
import { AppError } from '../../utils/AppError.js';
import { Category } from '../categories/category.model.js';
import { Product } from './product.model.js';

const service = createCrudService(Product);

async function validateCategory(orgId, categoryId) {
  if (categoryId && !(await Category.exists({ _id: categoryId, orgId }))) {
    throw new AppError(404, 'Category not found');
  }
}

export const productService = {
  ...service,
  async create(orgId, data) {
    await validateCategory(orgId, data.categoryId);
    return service.create(orgId, data);
  },
  async update(orgId, id, data) {
    await validateCategory(orgId, data.categoryId);
    return service.update(orgId, id, data);
  },
};

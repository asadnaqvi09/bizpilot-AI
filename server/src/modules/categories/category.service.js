// Category CRUD. Delete tab block hota hai jab koi product is category mein ho.

import { AppError } from '../../utils/AppError.js';
import { createCrudService } from '../common/crudService.js';
import { Product } from '../products/product.model.js';
import { Category } from './category.model.js';

const service = createCrudService(Category, { searchFields: ['name'] });

export const categoryService = {
  ...service,
  // Agar koi product is category mein hai to delete block (warna product ka categoryId dangling reh jata).
  async remove(orgId, id) {
    if (await Product.exists({ orgId, categoryId: id })) {
      throw new AppError(409, 'Category is used by products; move or remove those products first');
    }
    return service.remove(orgId, id);
  },
};

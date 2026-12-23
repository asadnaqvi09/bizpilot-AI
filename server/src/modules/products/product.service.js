// Product CRUD + category check. Jis product ki stock history ho wo delete nahi hota (isActive:false karo).

import { createCrudService } from '../common/crudService.js';
import { AppError } from '../../utils/AppError.js';
import { Category } from '../categories/category.model.js';
import { Product } from './product.model.js';
import { StockMovement } from '../inventory/stockMovement.model.js';

const service = createCrudService(Product, {
  searchFields: ['name', 'sku'],
  buildFilter: (query) => ({
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
    // dashboard ke lowStock wali hi shart: stock <= threshold
    ...(query.lowStock ? { $expr: { $lte: ['$stock', '$lowStockThreshold'] } } : {}),
  }),
});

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
  // Jis product ki koi bhi stock movement hai (sale, purchase, adjustment) wo delete nahi hota.
  async remove(orgId, id) {
    if (await StockMovement.exists({ orgId, productId: id })) {
      throw new AppError(409, 'Product has stock history and cannot be deleted; set isActive to false instead');
    }
    return service.remove(orgId, id);
  },
};

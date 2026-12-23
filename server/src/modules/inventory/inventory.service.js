import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';
import { Product } from '../products/product.model.js';
import { StockMovement } from './stockMovement.model.js';
import { recordAudit } from '../audit/audit.service.js';
import {runInTransaction} from '../../utils/transaction.js';

export async function adjustStock({ orgId, productId, quantityChange, reason, referenceId, userId, session , audit = true }) {
  const condition = { _id: productId, orgId };
  if (quantityChange < 0) condition.stock = { $gte: Math.abs(quantityChange) };
  const product = await Product.findOneAndUpdate(
    condition,
    { $inc: { stock: quantityChange } },
    { new: false, runValidators: true, session },
  );
  if (!product) {
    const exists = await Product.exists({ _id: productId, orgId });
    throw new AppError(exists ? 409 : 404, exists ? 'Insufficient stock' : 'Product not found');
  }

  const quantityBefore = product.stock;
  const quantityAfter = quantityBefore + quantityChange;
  const [movement] = await StockMovement.create([{
    orgId, productId, quantityChange, quantityBefore, quantityAfter,
    reason, referenceId, createdBy: userId,
  }], { session });
  if (audit) {
    await recordAudit({
      orgId, userId, action: 'inventory.adjust',
      entity: 'Product', entityId: productId,
      metadata: { quantityChange, reason },
      session,
    });
  }
  return { productId, stock: quantityAfter, movement };
}

export async function listMovements(orgId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { orgId };
  if (query.productId) filter.productId = query.productId;
  const [data, total] = await Promise.all([
    StockMovement.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    StockMovement.countDocuments(filter),
  ]);
  return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export function adjustStockManual(data) {
  return runInTransaction((session) => adjustStock({ ...data, session }));
}
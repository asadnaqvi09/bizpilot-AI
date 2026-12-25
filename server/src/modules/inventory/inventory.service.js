// Stock ka sara logic: adjustStock (atomic), adjustStockManual (route ke liye), listMovements.

import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';
import { Product } from '../products/product.model.js';
import { StockMovement } from './stockMovement.model.js';
import { recordAudit } from '../audit/audit.service.js';
import { runInTransaction } from '../../utils/transaction.js';

// Stock badalne ka ek hi raasta (sale, purchase aur manual sab yahin se):
// 1) product.stock atomic $inc (kam karte waqt `stock >= qty` shart, warna 409)
// 2) StockMovement row (before/after ke saath)   3) optional audit row.
// session do to teeno writes us transaction ka hissa banti hain.
// audit: false = caller apni document-level audit khud likhta hai (sale/purchase).
export async function adjustStock({
  orgId,
  productId,
  quantityChange,
  reason,
  referenceId,
  userId,
  session,
  audit = true,
}) {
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
  const [movement] = await StockMovement.create(
    [
      {
        orgId,
        productId,
        quantityChange,
        quantityBefore,
        quantityAfter,
        reason,
        referenceId,
        createdBy: userId,
      },
    ],
    { session },
  );
  if (audit) {
    await recordAudit({
      orgId,
      userId,
      action: 'inventory.adjust',
      entity: 'Product',
      entityId: productId,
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
    StockMovement.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('productId', 'name sku') // history table mein naam dikhane ke liye
      .populate('createdBy', 'name')
      .lean(),
    StockMovement.countDocuments(filter),
  ]);
  return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

// POST /inventory/adjustments: teeno writes ek transaction mein.
// Sale/purchase apni transaction mein adjustStock ko seedha session ke saath call karte hain.
export function adjustStockManual(data) {
  return runInTransaction((session) => adjustStock({ ...data, session }));
}

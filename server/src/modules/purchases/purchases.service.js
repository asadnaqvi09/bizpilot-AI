// Purchase ka business logic. create/cancel transaction mein: purchase + stock + costPrice + movement + audit.

import { AppError } from '../../utils/AppError.js';
import { runInTransaction } from '../../utils/transaction.js';
import { createCrudService } from '../common/crudService.js';
import { Product } from '../products/product.model.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { Purchase } from './purchase.model.js';
import { adjustStock } from '../inventory/inventory.service.js';
import { recordAudit } from '../audit/audit.service.js';

// list/get mein supplier aur banane wale ka naam bhi aata hai; ?search= purchase number (id ka hissa) se dhoondhta hai
const service = createCrudService(Purchase, {
  searchById: true,
  populate: [
    ['supplierId', 'name phone'],
    ['createdBy', 'name'],
  ],
});

export const purchasesService = {
  ...service,

  create(orgId, data, userId) {
    return runInTransaction(async (session) => {
      if (data.supplierId && !(await Supplier.exists({ _id: data.supplierId, orgId }).session(session))) {
        throw new AppError(404, 'Supplier not found');
      }
      const ids = data.items.map((item) => item.productId);
      const products = await Product.find({ _id: { $in: ids }, orgId })
        .session(session)
        .lean();
      if (products.length !== new Set(ids.map(String)).size)
        throw new AppError(404, 'One or more products were not found');
      const byId = new Map(products.map((product) => [product._id.toString(), product]));

      // unitCost client se aati hai (supplier ka asal rate). Product sirf naam ke liye chahiye.
      const items = data.items.map(({ productId, quantity, unitCost }) => ({
        productId,
        name: byId.get(productId).name,
        quantity,
        unitCost,
        lineTotal: unitCost * quantity,
      }));

      const [purchase] = await Purchase.create(
        [
          {
            orgId,
            supplierId: data.supplierId,
            items,
            total: items.reduce((sum, item) => sum + item.lineTotal, 0),
            notes: data.notes,
            createdBy: userId,
          },
        ],
        { session },
      );

      for (const item of items) {
        await adjustStock({
          orgId,
          productId: item.productId,
          quantityChange: item.quantity,
          reason: `Purchase ${purchase.id}`,
          referenceId: purchase._id,
          userId,
          session,
          audit: false,
        });
        // Product ki costPrice = latest purchase ka rate (isi transaction mein).
        await Product.updateOne({ _id: item.productId, orgId }, { $set: { costPrice: item.unitCost } }, { session });
      }
      await recordAudit({
        orgId,
        userId,
        action: 'purchase.receive',
        entity: 'Purchase',
        entityId: purchase._id,
        metadata: { total: purchase.total, itemCount: items.length },
        session,
      });
      return purchase;
    });
  },

  async remove() {
    throw new AppError(409, 'Purchases cannot be deleted; cancel the purchase instead');
  },

  update(orgId, id, data, actorId) {
    if (!data.status) return service.update(orgId, id, data);
    return runInTransaction(async (session) => {
      const purchase = await Purchase.findOne({ _id: id, orgId }).session(session);
      if (!purchase) throw new AppError(404, 'Record not found');
      if (purchase.status === 'cancelled' && data.status !== 'cancelled') {
        throw new AppError(409, 'A cancelled purchase cannot be reinstated; create a new purchase instead');
      }
      if (purchase.status !== data.status) {
        // Cancel final hai (upar guard): sirf received -> cancelled, is liye stock hamesha kam hota hai.
        for (const item of purchase.items) {
          await adjustStock({
            orgId,
            productId: item.productId,
            quantityChange: -item.quantity,
            reason: `Purchase ${purchase.id} ${data.status}`,
            referenceId: purchase._id,
            userId: actorId,
            session,
            audit: false,
          });
        }
        await recordAudit({
          orgId,
          userId: actorId,
          action: 'purchase.cancel',
          entity: 'Purchase',
          entityId: purchase._id,
          session,
        });
        purchase.status = data.status;
      }
      if (data.notes !== undefined) purchase.notes = data.notes;
      await purchase.save({ session });
      return purchase;
    });
  },
};

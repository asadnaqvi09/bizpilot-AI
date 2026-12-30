// Sale ka business logic. create/void transaction mein: sale + stock + movement + audit sab ek saath ya kuch nahi.

import { AppError } from '../../utils/AppError.js';
import { runInTransaction } from '../../utils/transaction.js';
import { createCrudService } from '../common/crudService.js';
import { Customer } from '../customers/customer.model.js';
import { Product } from '../products/product.model.js';
import { Sale } from './sale.model.js';
import { adjustStock } from '../inventory/inventory.service.js';
import { recordAudit } from '../audit/audit.service.js';

// list/get mein customer aur banane wale ka naam bhi aata hai (UI mein id ki jagah naam dikhane ke liye)
const service = createCrudService(Sale, {
  searchById: true, // ?search=A1B2C3 se sale number se dhoondh sakte hain
  populate: [
    ['customerId', 'name phone'],
    ['createdBy', 'name'],
  ],
});

export const salesService = {
  ...service,

  create(orgId, data, userId) {
    return runInTransaction(async (session) => {
      if (data.customerId && !(await Customer.exists({ _id: data.customerId, orgId }).session(session))) {
        throw new AppError(404, 'Customer not found');
      }
      const ids = data.items.map((item) => item.productId);
      const products = await Product.find({ _id: { $in: ids }, orgId, isActive: true })
        .session(session)
        .lean();
      if (products.length !== new Set(ids.map(String)).size)
        throw new AppError(404, 'One or more products were not found');
      const byId = new Map(products.map((product) => [product._id.toString(), product]));
      const items = data.items.map(({ productId, quantity }) => {
        const product = byId.get(productId);
        return {
          productId,
          name: product.name,
          quantity,
          unitPrice: product.unitPrice,
          lineTotal: product.unitPrice * quantity,
          // Cost ka snapshot: baad mein product ki cost badle to purani sales ka profit na badle
          costPrice: product.costPrice ?? 0,
          costEstimated: !(product.costPrice > 0), // cost 0 = abhi purchase hi nahi hua, is liye andaza
        };
      });
      const [sale] = await Sale.create(
        [
          {
            orgId,
            customerId: data.customerId,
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
          quantityChange: -item.quantity,
          reason: `Sale ${sale.id}`,
          referenceId: sale._id,
          userId,
          session,
          audit: false,
        });
      }
      await recordAudit({
        orgId,
        userId,
        action: 'sale.create',
        entity: 'Sale',
        entityId: sale._id,
        metadata: { total: sale.total, itemCount: items.length },
        session,
      });
      return sale;
    });
  },

  async remove() {
    throw new AppError(409, 'Sales cannot be deleted; void the sale instead');
  },

  update(orgId, id, data, actorId) {
    if (!data.status) return service.update(orgId, id, data);
    return runInTransaction(async (session) => {
      const sale = await Sale.findOne({ _id: id, orgId }).session(session);
      if (!sale) throw new AppError(404, 'Record not found');
      if (sale.status === 'void' && data.status !== 'void') {
        throw new AppError(409, 'A voided sale cannot be restored; create a new sale instead');
      }
      if (sale.status !== data.status) {
        // Void final hai (upar guard): sirf completed -> void, is liye stock hamesha wapas aata hai.
        for (const item of sale.items) {
          await adjustStock({
            orgId,
            productId: item.productId,
            quantityChange: item.quantity,
            reason: `Sale ${sale.id} ${data.status}`,
            referenceId: sale._id,
            userId: actorId,
            session,
            audit: false,
          });
        }
        await recordAudit({
          orgId,
          userId: actorId,
          action: 'sale.void',
          entity: 'Sale',
          entityId: sale._id,
          session,
        });
        sale.status = data.status;
      }
      if (data.notes !== undefined) sale.notes = data.notes;
      await sale.save({ session });
      return sale;
    });
  },
};

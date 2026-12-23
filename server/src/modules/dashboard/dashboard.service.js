// Dashboard ke counts aur is mahine ki sales/purchases (sab amounts paisa mein, mahina UTC ke hisaab se).

import mongoose from 'mongoose';
import { Category } from '../categories/category.model.js';
import { Customer } from '../customers/customer.model.js';
import { Product } from '../products/product.model.js';
import { Purchase } from '../purchases/purchase.model.js';
import { Sale } from '../sales/sale.model.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { User } from '../users/user.model.js';

export async function getDashboard(orgId) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)); // server ke timezone par depend nahi
  const [categories, products, suppliers, customers, users, lowStock, sales, purchases] = await Promise.all([
    Category.countDocuments({ orgId }),
    Product.countDocuments({ orgId, isActive: true }),
    Supplier.countDocuments({ orgId }),
    Customer.countDocuments({ orgId }),
    User.countDocuments({ orgId, isActive: true }),
    Product.countDocuments({
      orgId,
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }),
    Sale.aggregate([
      {
        $match: {
          orgId: new mongoose.Types.ObjectId(orgId),
          createdAt: { $gte: monthStart },
          status: 'completed',
        },
      },
      {
        $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } },
      },
    ]),
    Purchase.aggregate([
      {
        $match: {
          orgId: new mongoose.Types.ObjectId(orgId),
          createdAt: { $gte: monthStart },
          status: 'received',
        },
      },
      { $group: { _id: null, count: { $sum: 1 }, spend: { $sum: '$total' } } },
    ]),
  ]);

  return {
    counts: { categories, products, suppliers, customers, users, lowStock },
    thisMonth: {
      sales: sales[0] ?? { count: 0, revenue: 0 },
      purchases: purchases[0] ?? { count: 0, spend: 0 },
    },
  };
}

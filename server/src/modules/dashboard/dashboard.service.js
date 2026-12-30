// Dashboard ke counts aur is mahine ki sales/purchases (sab amounts minor unit mein, mahina business ke timezone ke hisaab se).

import mongoose from 'mongoose';
import { hasPermission } from '../../config/permissions.js';
import { Category } from '../categories/category.model.js';
import { Customer } from '../customers/customer.model.js';
import { Product } from '../products/product.model.js';
import { Purchase } from '../purchases/purchase.model.js';
import { computeTotals } from '../reports/reports.service.js';
import { Sale } from '../sales/sale.model.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { addDays, dayKey, getOrgSettings, startOfDay } from '../../utils/orgSettings.js';
import { User } from '../users/user.model.js';

// role: profit sirf 'report:read' wale ko jata hai (staff ko cost/profit nahi dikhana)
export async function getDashboard(orgId, role) {
  const { timezone } = await getOrgSettings(orgId);
  const monthStart = startOfDay(`${dayKey(timezone).slice(0, 7)}-01`, timezone); // business ke mahine ki pehli tareekh, raat 12 baje
  const monthEnd = startOfDay(addDays(dayKey(timezone), 1), timezone); // aaj ka din khatam hone tak
  const canSeeProfit = hasPermission(role, 'report:read');
  const [categories, products, suppliers, customers, users, lowStock, sales, purchases, profit] = await Promise.all([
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
    canSeeProfit ? computeTotals(orgId, monthStart, monthEnd) : null,
  ]);

  return {
    counts: { categories, products, suppliers, customers, users, lowStock },
    thisMonth: {
      sales: sales[0] ?? { count: 0, revenue: 0 },
      purchases: purchases[0] ?? { count: 0, spend: 0 },
      ...(profit
        ? {
            profit: {
              revenue: profit.revenue,
              cogs: profit.cogs,
              grossProfit: profit.grossProfit,
              marginPercent: profit.marginPercent,
              estimatedSharePercent: profit.estimatedSharePercent,
            },
          }
        : {}),
    },
  };
}

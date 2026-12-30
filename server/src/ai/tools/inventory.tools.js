// Inventory ke tools: kam stock, product dhoondna, stock ka khulasa, na bikne wala maal.

import { z } from 'zod';
import { hasPermission } from '../../config/permissions.js';
import { Product } from '../../modules/products/product.model.js';
import { Sale } from '../../modules/sales/sale.model.js';
import { escapeRegex, limitInput, rs, toObjectId } from './utils.tools.js';

// Cost price sirf wo dekhe jo product edit kar sakta hai (staff nahi)
const canSeeCost = (role) => hasPermission(role, 'product:write');
const DAY_MS = 24 * 60 * 60 * 1000;

export const inventoryTools = [
  {
    name: 'get_low_stock_products',
    description:
      'Active products whose stock is at or below their low-stock threshold (includes out of stock), lowest stock first.',
    permission: 'inventory:read',
    input: z.object({ limit: limitInput() }),
    async handler({ orgId }, { limit }) {
      const filter = { orgId, isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } };
      const [total, products] = await Promise.all([
        Product.countDocuments(filter),
        Product.find(filter)
          .sort({ stock: 1 })
          .limit(limit)
          .select('name sku stock lowStockThreshold')
          .lean(),
      ]);
      return {
        totalLowStock: total,
        shown: products.length,
        products: products.map((p) => ({
          name: p.name,
          sku: p.sku,
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
        })),
      };
    },
  },

  {
    name: 'search_products',
    description: 'Find products by part of the name or SKU. Shows price and current stock.',
    permission: 'product:read',
    input: z.object({
      query: z.string().trim().min(1).max(80).describe('Part of product name or SKU'),
      limit: limitInput(),
    }),
    async handler({ orgId, role }, { query, limit }) {
      const pattern = new RegExp(escapeRegex(query), 'i');
      const products = await Product.find({
        orgId,
        $or: [{ name: pattern }, { sku: pattern }],
      })
        .sort({ name: 1 })
        .limit(limit)
        .select('name sku unitPrice costPrice stock lowStockThreshold isActive')
        .lean();
      return {
        shown: products.length,
        products: products.map((p) => ({
          name: p.name,
          sku: p.sku,
          sellingPriceAmount: rs(p.unitPrice),
          ...(canSeeCost(role) ? { costPriceAmount: rs(p.costPrice) } : {}),
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          isActive: p.isActive,
        })),
      };
    },
  },

  {
    name: 'get_inventory_summary',
    description:
      'Overall stock picture: number of active products, how many are out of stock or low, and the total stock value.',
    permission: 'inventory:read',
    input: z.object({}),
    async handler({ orgId, role }) {
      const [row] = await Product.aggregate([
        { $match: { orgId: toObjectId(orgId), isActive: true } },
        {
          $group: {
            _id: null,
            activeProducts: { $sum: 1 },
            outOfStock: { $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] } },
            lowStock: {
              $sum: { $cond: [{ $lte: ['$stock', '$lowStockThreshold'] }, 1, 0] },
            },
            units: { $sum: '$stock' },
            valueAtSellingPrice: { $sum: { $multiply: ['$stock', '$unitPrice'] } },
            valueAtCost: { $sum: { $multiply: ['$stock', '$costPrice'] } },
          },
        },
      ]);
      const r = row ?? {};
      return {
        activeProducts: r.activeProducts ?? 0,
        outOfStock: r.outOfStock ?? 0,
        lowStockIncludingOut: r.lowStock ?? 0,
        totalUnitsInStock: r.units ?? 0,
        stockValueAtSellingPriceAmount: rs(r.valueAtSellingPrice),
        ...(canSeeCost(role) ? { stockValueAtCostAmount: rs(r.valueAtCost) } : {}),
      };
    },
  },

  {
    name: 'get_unsold_products',
    description:
      'Products that have stock but had NO completed sale in the last N days (slow or dead stock), biggest stock first.',
    permission: 'inventory:read',
    input: z.object({
      days: z.coerce.number().int().min(1).max(365).default(30).describe('Look-back window in days'),
      limit: limitInput(),
    }),
    async handler({ orgId }, { days, limit }) {
      const since = new Date(Date.now() - days * DAY_MS);
      const soldIds = await Sale.distinct('items.productId', {
        orgId,
        status: 'completed',
        createdAt: { $gte: since },
      });
      const filter = { orgId, isActive: true, stock: { $gt: 0 }, _id: { $nin: soldIds } };
      const [total, products] = await Promise.all([
        Product.countDocuments(filter),
        Product.find(filter)
          .sort({ stock: -1 })
          .limit(limit)
          .select('name sku stock unitPrice')
          .lean(),
      ]);
      return {
        days,
        totalUnsold: total,
        shown: products.length,
        products: products.map((p) => ({
          name: p.name,
          sku: p.sku,
          stock: p.stock,
          stockValueAtSellingPriceAmount: rs(p.stock * p.unitPrice),
        })),
      };
    },
  },
];
// Product collection. Prices paisa mein (integer). stock sirf inventory.service se badalta hai, PATCH se nahi.

import mongoose from 'mongoose';
import { moneyField } from '../../utils/money.js';

const productSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    sku: { type: String, required: true, trim: true, uppercase: true },
    description: { type: String, trim: true, maxlength: 1000 },
    unitPrice: moneyField({ required: true, default: 0, min: 0 }),
    costPrice: moneyField({ default: 0, min: 0 }),
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

productSchema.index({ orgId: 1, createdAt: -1 });
export const Product = mongoose.model('Product', productSchema);

// Sale collection. items mein naam/price ka snapshot rakha jata hai taake baad mein product badle to sale na badle.

import mongoose from 'mongoose';
import { moneyField } from '../../utils/money.js';

const saleItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: moneyField({ required: true, min: 0 }),
    lineTotal: moneyField({ required: true, min: 0 }),
  },
  { _id: false },
);

const saleSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    items: { type: [saleItemSchema], required: true, validate: (items) => items.length > 0 },
    total: moneyField({ required: true, min: 0 }),
    status: { type: String, enum: ['completed', 'void'], default: 'completed' },
    notes: { type: String, trim: true, maxlength: 1000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

saleSchema.index({ orgId: 1, status: 1, createdAt: -1 });
export const Sale = mongoose.model('Sale', saleSchema);

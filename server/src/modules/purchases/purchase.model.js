// Purchase collection (supplier se maal ki receiving). unitCost client se aati hai, paisa mein.

import mongoose from 'mongoose';
import { moneyField } from '../../utils/money.js';

const purchaseItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: moneyField({ required: true, min: 0 }),
    lineTotal: moneyField({ required: true, min: 0 }),
  },
  { _id: false },
);

const purchaseSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    items: { type: [purchaseItemSchema], required: true, validate: (items) => items.length > 0 },
    total: moneyField({ required: true, min: 0 }),
    status: { type: String, enum: ['received', 'cancelled'], default: 'received' },
    notes: { type: String, trim: true, maxlength: 1000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

purchaseSchema.index({ orgId: 1, createdAt: -1 });
export const Purchase = mongoose.model('Purchase', purchaseSchema);

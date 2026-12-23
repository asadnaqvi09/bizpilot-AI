// StockMovement = stock ka ledger. Har stock change ki row (before/after ke saath), kabhi edit nahi hoti.

import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    quantityChange: { type: Number, required: true },
    quantityBefore: { type: Number, required: true, min: 0 },
    quantityAfter: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true, maxlength: 200 },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

stockMovementSchema.index({ orgId: 1, productId: 1, createdAt: -1 });
export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);

// InvoiceScan: ek invoice ki tasveer se nikala hua data, jab tak insaan usay check na kar le. Asli file save nahi hoti (sirf naam).
// status: review (check hona baqi) -> converting (purchase ban rahi hai, double click se bachao) -> converted (purchase ban gayi)
//         ya discarded (rad). Purchase aur stock sirf converted par badalte hain, aur wo bhi insaan ke kehne par.
// Amounts minor unit mein (paisa), baqi app ki tarah.

import mongoose from 'mongoose';
import { moneyField } from '../../utils/money.js';

const lineSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, maxlength: 300 },
    quantity: { type: Number, required: true, min: 0 },
    unitCost: moneyField({ required: true, min: 0 }),
    lineTotal: moneyField({ required: true, min: 0 }),
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null }, // match mila to
    matchScore: { type: Number, default: 0 }, // 0..1: 1 = pakka
  },
  { _id: false },
);

const invoiceScanSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['review', 'converting', 'converted', 'discarded'], default: 'review' },
    fileName: { type: String, maxlength: 200 },
    supplierName: { type: String, maxlength: 200 }, // invoice par jo likha tha
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null }, // match mila to
    invoiceNumber: { type: String, maxlength: 80 },
    invoiceDate: { type: String, maxlength: 10 }, // 'YYYY-MM-DD' ya khali
    items: { type: [lineSchema], default: [] },
    extractedTotal: { type: Number, default: null }, // invoice par likha total (minor unit), agar mila
    warnings: { type: [String], default: [] },
    purchaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Purchase', default: null },
    provider: { type: String },
    model: { type: String },
  },
  { timestamps: true },
);

invoiceScanSchema.index({ orgId: 1, createdAt: -1 });
export const InvoiceScan = mongoose.model('InvoiceScan', invoiceScanSchema);

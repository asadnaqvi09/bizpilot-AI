import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String, trim: true, maxlength: 40 },
  address: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

export const Supplier = mongoose.model('Supplier', supplierSchema);

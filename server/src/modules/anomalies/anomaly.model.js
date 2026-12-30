// Anomaly = "kuch ghalat lag raha hai" ka alert (jaise bohat zyada void sales). Scan khud banata hai, insaan sirf dekh kar
// acknowledge ya dismiss karta hai. Faisla (kisi ko kuch kehna) insaan ka hai, system sirf shak batata hai.
// dedupeKey: ek hi waqia dobara scan hone par dobara alert na bane (unique per org). Dismiss kiya hua alert wapas nahi aata.
// metrics mein raw numbers hain (amounts minor unit mein): text/currency client dikhata hai, taake business ki currency lage.

import mongoose from 'mongoose';

export const ANOMALY_RULES = ['void_spike', 'price_jump', 'sales_drop'];
export const ANOMALY_STATUSES = ['open', 'acknowledged', 'dismissed'];

const anomalySchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    rule: { type: String, enum: ANOMALY_RULES, required: true },
    severity: { type: String, enum: ['warning', 'critical'], required: true },
    title: { type: String, required: true, maxlength: 200 },
    day: { type: String, required: true }, // business ka din jab waqia hua, 'YYYY-MM-DD'
    entity: {
      kind: { type: String }, // 'User' | 'Purchase'
      id: { type: mongoose.Schema.Types.ObjectId },
    },
    metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    dedupeKey: { type: String, required: true },
    status: { type: String, enum: ANOMALY_STATUSES, default: 'open' },
    statusBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    statusAt: { type: Date, default: null },
  },
  { timestamps: true },
);

anomalySchema.index({ orgId: 1, dedupeKey: 1 }, { unique: true });
anomalySchema.index({ orgId: 1, status: 1, createdAt: -1 });
export const Anomaly = mongoose.model('Anomaly', anomalySchema);

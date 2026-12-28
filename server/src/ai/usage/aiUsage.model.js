// AiUsage: roz ki ek row per user, aur ek row poori org ki (userId null). Isse limit aur kharcha dono dikhta hai.

import mongoose from 'mongoose';

// Kaun se kaam par AI use hota hai. Naya kaam aaye to yahan add karein.
export const AI_FEATURES = ['chat', 'embedding', 'ocr', 'insight', 'forecast'];

const aiUsageSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = poori org
    day: { type: String, required: true }, // 'YYYY-MM-DD' (Pakistan ka din)
    requests: { type: Number, default: 0 },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    // Jaise { gemini: 12, groq: 2 } aur { chat: 13, embedding: 1 }. Default jaan-boojh kar nahi,
    // kyunke $inc ke saath upsert par conflict ho jata hai.
    byProvider: { type: mongoose.Schema.Types.Mixed },
    byFeature: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true },
);

// Ek user ki ek din mein sirf ek row. Limit ki atomic ginti isi unique index par tiki hai.
aiUsageSchema.index({ orgId: 1, userId: 1, day: 1 }, { unique: true });
// 90 din baad purani rows khud delete (free tier ka hisaab itna purana nahi chahiye)
aiUsageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const AiUsage = mongoose.model('AiUsage', aiUsageSchema);
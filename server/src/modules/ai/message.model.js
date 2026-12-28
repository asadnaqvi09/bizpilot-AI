// Message = chat ka ek sawal ya jawab. Sirf user aur assistant ke messages save hote hain (tools ka data nahi).

import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    // Sirf assistant ke messages par: jawab banane mein kaun se tools chale aur kis provider ne diya
    toolsUsed: { type: [String], default: undefined },
    provider: { type: String },
    model: { type: String },
    inputTokens: { type: Number },
    outputTokens: { type: Number },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
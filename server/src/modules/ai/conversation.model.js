// Conversation = ek chat ka dhancha (title aur aakhri activity). Sirf banane wale user ki apni hoti hai.

import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    lastMessageAt: { type: Date, required: true },
  },
  { timestamps: true },
);

conversationSchema.index({ orgId: 1, userId: 1, lastMessageAt: -1 }); // sidebar ki list isi order mein

export const Conversation = mongoose.model('Conversation', conversationSchema);
// DocumentChunk = document ka ek chhota tukra. `embedding` (numbers ki list) 2.2.2 mein bharegi.

import mongoose from 'mongoose';

const documentChunkSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    index: { type: Number, required: true, min: 0 }, // document mein tarteeb
    label: { type: String, required: true, maxlength: 200 }, // 'Page 3' ya 'Sheet: Prices'
    text: { type: String, required: true, maxlength: 4000 },
    // select:false: normal queries mein bhari list saath nahi aati
    embedding: { type: [Number], select: false },
  },
  { timestamps: true },
);

documentChunkSchema.index({ documentId: 1, index: 1 });
documentChunkSchema.index({ orgId: 1 });

export const DocumentChunk = mongoose.model('DocumentChunk', documentChunkSchema);
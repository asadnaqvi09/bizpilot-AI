// Document = upload ki hui file ka record (naam, qisam, status). File khud save nahi hoti, sirf uske chunks.

import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    filename: { type: String, required: true, trim: true, maxlength: 120 }, // sirf dikhane ke liye
    fileType: { type: String, enum: ['pdf', 'xlsx'], required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    contentHash: { type: String, required: true }, // SHA-256: same file dobara upload na ho
    status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
    chunkCount: { type: Number, default: 0 },
    partCount: { type: Number, default: 0 }, // PDF ke pages ya Excel ki sheets
  },
  { timestamps: true },
);

documentSchema.index({ orgId: 1, contentHash: 1 }, { unique: true });
documentSchema.index({ orgId: 1, createdAt: -1 });

export const Document = mongoose.model('Document', documentSchema);
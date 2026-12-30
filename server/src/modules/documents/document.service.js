// Document ka sara kaam: file check -> text nikalna -> chunks -> save. Fail hone par kuch adhoora nahi bachta.

import { createHash } from 'node:crypto';
import path from 'node:path';
import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';
import { recordAudit } from '../audit/audit.service.js';
import { MAX_CHUNKS, chunkSections } from './chunker.js';
import { Document } from './document.model.js';
import { DocumentChunk } from './documentChunk.model.js';
import { parseExcel } from './parsers/excel.parser.js';
import { parsePdf } from './parsers/pdf.parser.js';
import { embedTexts } from '../../ai/embeddings/embeddings.js';
import { releaseRequest, reserveRequest } from '../../ai/usage/usage.service.js';
import { searchDocuments } from '../rag/rag.service.js';

const MAX_DOCUMENTS_PER_ORG = 50;

// Naam aur mimetype par bharosa nahi: file ke pehle bytes dekhte hain (PDF: %PDF-, xlsx: zip ka PK header)
function detectType(file) {
  const name = file.originalname.toLowerCase();
  const head = file.buffer.subarray(0, 5);
  if (name.endsWith('.pdf') && head.toString('latin1') === '%PDF-') return 'pdf';
  const isZip = head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
  if (name.endsWith('.xlsx') && isZip) return 'xlsx';
  throw new AppError(415, 'Only PDF and Excel (.xlsx) files are supported');
}

// Naam sirf dikhane ke liye: folder ka hissa aur ajeeb characters hata dete hain
function cleanFilename(name) {
  return (
    path
      .basename(name)
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .slice(0, 120) || 'document'
  );
}

const toView = (document) => ({
  id: String(document._id),
  filename: document.filename,
  fileType: document.fileType,
  sizeBytes: document.sizeBytes,
  status: document.status,
  chunkCount: document.chunkCount,
  partCount: document.partCount,
  uploadedBy: document.uploadedBy?.name ?? undefined,
  createdAt: document.createdAt,
});

export async function uploadDocument({ auth, file }) {
  if (!file) throw new AppError(400, 'Choose a file to upload (form field name: file)');
  const fileType = detectType(file);

  if ((await Document.countDocuments({ orgId: auth.orgId })) >= MAX_DOCUMENTS_PER_ORG) {
    throw new AppError(409, `You can keep up to ${MAX_DOCUMENTS_PER_ORG} documents. Delete one first.`);
  }

  // Embeddings Gemini se banti hain: ye 1 AI request ginti hai. Kuch fail ho to neeche wapas kar dete hain.
  const slot = await reserveRequest({ orgId: auth.orgId, userId: auth.userId });

  let document;
  try {
    document = await Document.create({
      orgId: auth.orgId,
      uploadedBy: auth.userId,
      filename: cleanFilename(file.originalname),
      fileType,
      sizeBytes: file.size,
      contentHash: createHash('sha256').update(file.buffer).digest('hex'),
    });

    const parsed = fileType === 'pdf' ? await parsePdf(file.buffer) : await parseExcel(file.buffer);
    const chunks = chunkSections(parsed.sections);
    if (!chunks.length) {
      throw new AppError(422, 'No readable text found. Scanned documents are not supported yet.');
    }
    if (chunks.length > MAX_CHUNKS) {
      throw new AppError(422, 'This file is too large. Please split it into smaller files.');
    }

    // Pehle numbers banao, phir save: is tarah bina embedding ka chunk kabhi database mein nahi hota
    const vectors = await embedTexts(
      chunks.map((chunk) => chunk.text),
      { orgId: auth.orgId, userId: auth.userId, day: slot.day },
    );

    await DocumentChunk.insertMany(
      chunks.map((chunk, index) => ({
        orgId: auth.orgId,
        documentId: document._id,
        index,
        label: chunk.label,
        text: chunk.text,
        embedding: vectors[index],
      })),
    );
    document.status = 'ready';
    document.chunkCount = chunks.length;
    document.partCount = parsed.partCount;
    await document.save();
  } catch (error) {
    // Request wapas, aur kuch adhoora na bache
    await releaseRequest({ orgId: auth.orgId, userId: auth.userId, day: slot.day });
    if (document) {
      await Promise.all([
        DocumentChunk.deleteMany({ documentId: document._id }),
        Document.deleteOne({ _id: document._id }),
      ]);
    } else if (error?.code === 11000) {
      throw new AppError(409, 'This file is already uploaded');
    }
    throw error;
  }

  await recordAudit({
    orgId: auth.orgId,
    userId: auth.userId,
    action: 'document.upload',
    entity: 'Document',
    entityId: document._id,
    metadata: { filename: document.filename, fileType, chunks: document.chunkCount },
  });
  return toView(document);
}

export async function listDocuments(auth, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { orgId: auth.orgId };
  const [rows, total] = await Promise.all([
    Document.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploadedBy', 'name')
      .lean(),
    Document.countDocuments(filter),
  ]);
  return { data: rows.map(toView), pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function deleteDocument(auth, id) {
  const document = await Document.findOneAndDelete({ _id: id, orgId: auth.orgId });
  if (!document) throw new AppError(404, 'Document not found');
  await DocumentChunk.deleteMany({ documentId: document._id, orgId: auth.orgId });
  await recordAudit({
    orgId: auth.orgId,
    userId: auth.userId,
    action: 'document.delete',
    entity: 'Document',
    entityId: document._id,
    metadata: { filename: document.filename },
  });
  return { deleted: true };
}

// Documents mein search (abhi test ke liye, baad mein UI aur AI tool bhi yahi istemal karenge)
export async function searchDocumentChunks(auth, query) {
  const slot = await reserveRequest({ orgId: auth.orgId, userId: auth.userId });
  try {
    return await searchDocuments({
      orgId: auth.orgId,
      query,
      usage: { orgId: auth.orgId, userId: auth.userId, day: slot.day },
    });
  } catch (error) {
    await releaseRequest({ orgId: auth.orgId, userId: auth.userId, day: slot.day });
    throw error;
  }
}
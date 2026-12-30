// RAG search: sawal ko numbers mein badlo, Atlas se sab se milte-julte tukre lo, aur document ka naam saath do.
// orgId ka filter har search mein hota hai: ek business ke documents doosre ko kabhi nahi milte.

import mongoose from 'mongoose';
import { embedQuery } from '../../ai/embeddings/embeddings.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { Document } from '../documents/document.model.js';
import { DocumentChunk } from '../documents/documentChunk.model.js';

// Atlas mein banaye gaye index ka naam (neeche step 9 mein)
export const VECTOR_INDEX = 'chunk_vector_index';

const DEFAULT_LIMIT = 5;
const NUM_CANDIDATES = 100;
// Atlas cosine score 0 se 1 ke beech deta hai. Bekaar tukre aayein to ye barhayen (jaise 0.75).
const MIN_SCORE = 0.6;

export async function searchDocuments({ orgId, query, limit = DEFAULT_LIMIT, usage }) {
  const queryVector = await embedQuery(query, usage);

  let rows;
  try {
    rows = await DocumentChunk.aggregate([
      {
        $vectorSearch: {
          index: VECTOR_INDEX,
          path: 'embedding',
          queryVector,
          numCandidates: NUM_CANDIDATES,
          limit,
          // Aggregate mein mongoose khud ObjectId nahi banata, is liye hum khud
          filter: { orgId: new mongoose.Types.ObjectId(String(orgId)) },
        },
      },
      {
        $project: {
          _id: 0,
          documentId: 1,
          label: 1,
          text: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);
  } catch (error) {
    logger.error({ err: error }, 'Vector search failed');
    throw new AppError(503, 'Document search is not available right now');
  }

  const relevant = rows.filter((row) => row.score >= MIN_SCORE);
  if (!relevant.length) return [];

  // Document ka naam, aur sirf wo jo abhi bhi maujood aur ready hain
  const documents = await Document.find({
    _id: { $in: [...new Set(relevant.map((row) => String(row.documentId)))] },
    orgId,
    status: 'ready',
  })
    .select('filename')
    .lean();
  const names = new Map(documents.map((document) => [String(document._id), document.filename]));

  return relevant
    .filter((row) => names.has(String(row.documentId)))
    .map((row) => ({
      documentId: String(row.documentId),
      filename: names.get(String(row.documentId)),
      label: row.label, // 'Page 3' ya 'Sheet: Prices'
      text: row.text,
      score: Number(row.score.toFixed(3)),
    }));
}
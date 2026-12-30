// Embeddings ka common darwaza. Baaki code sirf isey use karta hai (aage doosra provider lagana ho to yahin).
// Errors ko AppError mein badalta hai aur tokens ka hisaab likhta hai.

import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { ProviderError } from '../llm/providerHttp.js';
import { recordUsage } from '../usage/usage.service.js';
import { EMBEDDING_DIMENSIONS, embedWithGemini } from './gemini.embeddings.js';

export { EMBEDDING_DIMENSIONS };

// usage = { orgId, userId, day } (optional). Diya ho to hisaab likha jata hai.
async function embed(texts, taskType, usage) {
  if (!env.GEMINI_API_KEY) throw new AppError(503, 'AI is not configured on this server');

  let vectors;
  try {
    vectors = await embedWithGemini(texts, taskType);
  } catch (error) {
    if (error instanceof ProviderError) {
      // Andar ki tafseel sirf log mein, client ko nahi
      logger.warn(
        { provider: error.provider, status: error.status, detail: error.detail },
        'Embedding request failed',
      );
      throw error.fallback
        ? new AppError(503, 'The AI service is busy. Please try again in a minute.')
        : new AppError(502, 'The AI request was rejected');
    }
    throw error;
  }

  if (usage) {
    // Gemini embeddings mein tokens nahi batata: 4 characters ~ 1 token ka andaza
    const characters = texts.reduce((sum, text) => sum + text.length, 0);
    await recordUsage({
      orgId: usage.orgId,
      userId: usage.userId,
      day: usage.day,
      feature: 'embedding',
      response: { provider: 'gemini', usage: { inputTokens: Math.ceil(characters / 4), outputTokens: 0 } },
    });
  }
  return vectors;
}

// Document ke tukre (kai ek saath)
export const embedTexts = (texts, usage) => embed(texts, 'RETRIEVAL_DOCUMENT', usage);

// User ka sawal (ek)
export async function embedQuery(text, usage) {
  const [vector] = await embed([text], 'RETRIEVAL_QUERY', usage);
  return vector;
}
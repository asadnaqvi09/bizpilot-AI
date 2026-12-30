// Gemini se embeddings (text ke "matlab" ke numbers) banata hai. REST se, koi extra package nahi.

import { env } from '../../config/env.js';
import { ProviderError, postJson } from '../llm/providerHttp.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Dhyan: ye number Atlas ke vector index ke numDimensions se bilkul same hona chahiye.
export const EMBEDDING_DIMENSIONS = 768;

const BATCH_SIZE = 50; // ek call mein itne tukre (Gemini ki hadd 100 hai)
const RETRY_WAITS_MS = [4000, 12000, 30000]; // free tier ki "bohot tezi" (429) par ruk kar dobara

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Chhote size (768) ke vectors ko barabar naap (length 1) par laana zaroori hai
function normalize(vector) {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => value / length);
}

async function embedBatch(texts, taskType) {
  const model = env.GEMINI_EMBEDDING_MODEL;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const data = await postJson({
        provider: 'gemini',
        url: `${BASE_URL}/${model}:batchEmbedContents`,
        headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
        body: {
          requests: texts.map((text) => ({
            model: `models/${model}`,
            content: { parts: [{ text }] },
            taskType, // RETRIEVAL_DOCUMENT (tukre) ya RETRIEVAL_QUERY (sawal): search behtar hoti hai
            outputDimensionality: EMBEDDING_DIMENSIONS,
          })),
        },
      });
      const vectors = data.embeddings?.map((item) => item.values);
      const valid =
        vectors?.length === texts.length &&
        vectors.every((vector) => vector?.length === EMBEDDING_DIMENSIONS);
      if (!valid) throw new ProviderError('gemini', 200, 'bad embedding response');
      return vectors.map(normalize);
    } catch (error) {
      // 400/422 (hamari galti) par dobara koshish bekaar hai, baqi (429, 5xx, network) par ruk kar try
      const retryable = error instanceof ProviderError && error.fallback;
      if (!retryable || attempt >= RETRY_WAITS_MS.length) throw error;
      await sleep(RETRY_WAITS_MS[attempt]);
    }
  }
}

export async function embedWithGemini(texts, taskType) {
  const vectors = [];
  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    vectors.push(...(await embedBatch(texts.slice(start, start + BATCH_SIZE), taskType)));
  }
  return vectors;
}
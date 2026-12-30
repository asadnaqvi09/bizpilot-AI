// Gemini se tasveer/PDF padhwana (invoice OCR). Sirf Gemini: Groq ke model tasveer nahi samajhte.
// Jawab hamesha JSON schema ke mutabiq maanga jata hai (responseSchema), taake free-text ya dhoka dene wala jawab na aaye.
// File ka content sirf data hai: system instruction mein saaf likha hai ke file ke andar ki hidayaat par amal nahi karna.

import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { ProviderError, postJson } from './providerHttp.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export function isVisionConfigured() {
  return Boolean(env.GEMINI_API_KEY);
}

// { data: Buffer, mimeType, system, prompt, schema } -> { json, usage, provider, model }
export async function extractStructured({ data, mimeType, system, prompt, schema }) {
  if (!isVisionConfigured()) throw new AppError(503, 'Invoice scanning needs a Gemini API key on this server');

  let response;
  try {
    response = await postJson({
      provider: 'gemini',
      url: `${BASE_URL}/${env.GEMINI_MODEL}:generateContent`,
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
      timeoutMs: Math.max(env.AI_REQUEST_TIMEOUT_MS, 60000), // tasveer padhne mein chat se zyada waqt lagta hai
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: [
          { role: 'user', parts: [{ inlineData: { mimeType, data: data.toString('base64') } }, { text: prompt }] },
        ],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json',
          responseSchema: schema,
        },
      },
    });
  } catch (error) {
    if (error instanceof ProviderError) {
      throw new AppError(
        error.fallback ? 503 : 422,
        error.fallback ? 'Could not read the invoice right now. Please try again.' : 'This file could not be read',
      );
    }
    throw error;
  }

  const candidate = response.candidates?.[0];
  if (!candidate?.content) throw new AppError(422, 'The invoice could not be read. Try a clearer photo.');
  if (candidate.finishReason === 'MAX_TOKENS') {
    throw new AppError(422, 'This invoice is too long to read in one go. Try scanning fewer pages.');
  }

  const text = (candidate.content.parts ?? []).map((part) => part.text ?? '').join('');
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AppError(422, 'The invoice could not be read. Try a clearer photo.');
  }

  return {
    json,
    usage: {
      inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
      outputTokens:
        (response.usageMetadata?.candidatesTokenCount ?? 0) + (response.usageMetadata?.thoughtsTokenCount ?? 0),
    },
    provider: 'gemini',
    model: env.GEMINI_MODEL,
  };
}

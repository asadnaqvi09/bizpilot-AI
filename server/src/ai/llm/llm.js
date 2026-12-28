// AI ka ek hi darwaza. Baqi code sirf `chat()` use kare, provider ka naam kahin na likhe.
//
// chat({ system, messages, tools, temperature, maxOutputTokens, provider })
//   messages: { role: 'user', content }
//           | { role: 'assistant', content, toolCalls: [{ id, name, args }] }
//           | { role: 'tool', toolCallId, name, content }
//   tools:    [{ name, description, parameters: <JSON schema> }]
//   provider: (optional) kisi ek provider ko force karna, jaise 'groq'
// Wapas: { text, toolCalls, usage: { inputTokens, outputTokens }, provider, model, finishReason }

import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { geminiProvider } from './gemini.provider.js';
import { groqProvider } from './groq.provider.js';
import { ProviderError } from './providerHttp.js';

const providers = { gemini: geminiProvider, groq: groqProvider };

// Sirf wohi providers jinki key .env mein maujood hai, AI_PROVIDER_ORDER ki tarteeb mein
function availableProviders(forced) {
  const names = forced ? [forced] : env.AI_PROVIDER_ORDER;
  return names.map((name) => providers[name]).filter((provider) => provider?.isConfigured());
}

export function configuredProviders() {
  return availableProviders().map((provider) => provider.name);
}

export async function chat(request) {
  const list = availableProviders(request.provider);
  if (!list.length) throw new AppError(503, 'AI is not configured on this server');

  const payload = {
    ...request,
    temperature: request.temperature ?? 0.2, // kam = zyada pakka jawab (business ke liye behtar)
    maxOutputTokens: request.maxOutputTokens ?? 1024,
  };

  for (const provider of list) {
    try {
      return await provider.chat(payload);
    } catch (error) {
      if (!(error instanceof ProviderError)) throw error; // hamara apna bug, chhupana nahi
      // Sirf provider ka naam, status aur wajah log hoti hai. User ka sawal/data kabhi nahi.
      logger.warn(
        { provider: error.provider, status: error.status, detail: error.detail },
        `AI provider failed: ${error.message}`,
      );
      if (!error.fallback) throw new AppError(502, 'The AI request was rejected');
    }
  }

  throw new AppError(503, 'AI service is temporarily unavailable. Please try again.');
}
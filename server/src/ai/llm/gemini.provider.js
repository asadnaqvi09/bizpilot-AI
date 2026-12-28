// Google Gemini. Hamara common format Gemini ke format mein badalta hai aur jawab wapas common format mein.

import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { ProviderError, postJson } from './providerHttp.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Gemini sirf JSON Schema ka ek hissa samajhta hai: extra keys hata kar type capital kar dete hain
function cleanSchema(schema) {
  if (Array.isArray(schema)) return schema.map(cleanSchema);
  if (!schema || typeof schema !== 'object') return schema;
  const cleaned = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'additionalProperties' || key === '$schema' || key === 'default') continue;
    cleaned[key] =
      key === 'type' && typeof value === 'string' ? value.toUpperCase() : cleanSchema(value);
  }
  return cleaned;
}

// user -> user, assistant -> model, tool result -> user (functionResponse)
function toContents(messages) {
  const contents = [];
  for (const message of messages) {
    if (message.role === 'user') {
      contents.push({ role: 'user', parts: [{ text: message.content }] });
    } else if (message.role === 'assistant') {
      const parts = [];
      if (message.content) parts.push({ text: message.content });
      for (const call of message.toolCalls ?? []) {
        parts.push({ functionCall: { name: call.name, args: call.args ?? {} } });
      }
      if (parts.length) contents.push({ role: 'model', parts });
    } else if (message.role === 'tool') {
      const part = { functionResponse: { name: message.name, response: { result: message.content } } };
      const last = contents.at(-1);
      // Ek saath kai tools chalein to unke jawab ek hi message mein jate hain
      if (last?.role === 'user' && last.parts.every((item) => item.functionResponse)) {
        last.parts.push(part);
      } else {
        contents.push({ role: 'user', parts: [part] });
      }
    }
  }
  return contents;
}

async function chat({ system, messages, tools, temperature, maxOutputTokens }) {
  const body = {
    contents: toContents(messages),
    generationConfig: { temperature, maxOutputTokens },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (tools?.length) {
    body.tools = [
      {
        functionDeclarations: tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          parameters: cleanSchema(tool.parameters),
        })),
      },
    ];
  }

  const data = await postJson({
    provider: 'gemini',
    url: `${BASE_URL}/${env.GEMINI_MODEL}:generateContent`,
    headers: { 'x-goog-api-key': env.GEMINI_API_KEY }, // key header mein, URL mein nahi (logs mein na aaye)
    body,
  });

  const candidate = data.candidates?.[0];
  if (!candidate?.content) {
    const reason = data.promptFeedback?.blockReason ?? candidate?.finishReason ?? 'empty';
    throw new ProviderError('gemini', 200, `no answer (${reason})`);
  }

  const parts = candidate.content.parts ?? [];
  return {
    text: parts
      .filter((part) => part.text)
      .map((part) => part.text)
      .join(''),
    toolCalls: parts
      .filter((part) => part.functionCall)
      .map((part) => ({
        id: randomUUID(), // Gemini id nahi deta, hum khud banate hain
        name: part.functionCall.name,
        args: part.functionCall.args ?? {},
      })),
    usage: {
      inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
      outputTokens:
        (data.usageMetadata?.candidatesTokenCount ?? 0) + (data.usageMetadata?.thoughtsTokenCount ?? 0),
    },
    provider: 'gemini',
    model: env.GEMINI_MODEL,
    finishReason: candidate.finishReason,
  };
}

export const geminiProvider = {
  name: 'gemini',
  isConfigured: () => Boolean(env.GEMINI_API_KEY),
  chat,
};
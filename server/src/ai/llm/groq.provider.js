// Groq (OpenAI jaisa format). Free tier par tez chalta hai, Gemini ka fallback.

import { env } from '../../config/env.js';
import { ProviderError, postJson } from './providerHttp.js';

const URL = 'https://api.groq.com/openai/v1/chat/completions';

function toMessages(system, messages) {
  const result = [];
  if (system) result.push({ role: 'system', content: system });
  for (const message of messages) {
    if (message.role === 'user') {
      result.push({ role: 'user', content: message.content });
    } else if (message.role === 'assistant') {
      const entry = { role: 'assistant', content: message.content ?? null };
      if (message.toolCalls?.length) {
        entry.tool_calls = message.toolCalls.map((call) => ({
          id: call.id,
          type: 'function',
          function: { name: call.name, arguments: JSON.stringify(call.args ?? {}) },
        }));
      }
      result.push(entry);
    } else if (message.role === 'tool') {
      result.push({
        role: 'tool',
        tool_call_id: message.toolCallId,
        content: typeof message.content === 'string' ? message.content : JSON.stringify(message.content),
      });
    }
  }
  return result;
}

function parseArgs(raw) {
  try {
    return JSON.parse(raw || '{}');
  } catch {
    return {}; // model ne kharab JSON diya: khali args, tool ki validation pakad legi
  }
}

async function chat({ system, messages, tools, temperature, maxOutputTokens }) {
  const body = {
    model: env.GROQ_MODEL,
    messages: toMessages(system, messages),
    temperature,
    max_tokens: maxOutputTokens,
  };
  if (tools?.length) {
    body.tools = tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters ?? { type: 'object', properties: {} },
      },
    }));
  }

  const data = await postJson({
    provider: 'groq',
    url: URL,
    headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
    body,
  });

  const choice = data.choices?.[0];
  if (!choice?.message) throw new ProviderError('groq', 200, 'no answer');

  return {
    text: choice.message.content ?? '',
    toolCalls: (choice.message.tool_calls ?? []).map((call) => ({
      id: call.id,
      name: call.function.name,
      args: parseArgs(call.function.arguments),
    })),
    usage: {
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    },
    provider: 'groq',
    model: env.GROQ_MODEL,
    finishReason: choice.finish_reason,
  };
}

export const groqProvider = {
  name: 'groq',
  isConfigured: () => Boolean(env.GROQ_API_KEY),
  chat,
};
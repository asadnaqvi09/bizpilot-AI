// Provider API ko call karne ka common helper aur un ke errors ki shakal.

import { env } from '../../config/env.js';

// fallback=true ka matlab: is provider se kaam nahi hua, agla provider try karo.
// fallback=false (400/422) ka matlab hamari request hi galat hai, doosre ko bhejne ka faida nahi.
export class ProviderError extends Error {
  constructor(provider, status, message, { fallback = true, detail } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.provider = provider;
    this.status = status;
    this.fallback = fallback;
    this.detail = detail;
  }
}

export async function postJson({ provider, url, headers, body, timeoutMs = env.AI_REQUEST_TIMEOUT_MS }) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs), // latak jaye to cancel
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError';
    throw new ProviderError(provider, 0, timedOut ? 'request timed out' : 'network error');
  }

  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 300); // sirf log ke liye
    throw new ProviderError(provider, response.status, `HTTP ${response.status}`, {
      fallback: ![400, 422].includes(response.status),
      detail,
    });
  }

  return response.json();
}
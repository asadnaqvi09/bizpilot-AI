// Har API request yahan se guzarti hai. Teen kaam:
//   1. Redux se accessToken utha kar `Authorization: Bearer ...` header lagana.
//   2. Cookie bhejna (credentials: 'include'), taake refresh token wali httpOnly cookie server tak pohanche.
//   3. 401 aaye to (token expire) EK baar refresh karke wohi request dobara bhejna.
//
// Single-flight refresh: agar 5 requests ek saath 401 par girein to refresh sirf EK dafa chalta hai, baqi 4 uska
// intezar karti hain. Wajah: server refresh token har dafa rotate karta hai; parallel refresh purana token dobara
// istemal karega aur server isay "chori" samajh kar poori login family revoke kar dega.

import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '../config/env.js';
import { clearCredentials, selectAccessToken, setAccessToken } from '../features/auth/authSlice.js';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.API_URL,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = selectAccessToken(getState());
    if (token) headers.set('authorization', `Bearer ${token}`);
    return headers;
  },
});

// In urls par 401 ka matlab "token expire" nahi (jaise login par ghalat password), isliye refresh try nahi hota.
const NO_REFRESH_URLS = ['/auth/login', '/auth/register', '/auth/refresh'];

function getUrl(args) {
  return typeof args === 'string' ? args : args.url;
}

// Ek waqt mein sirf ek refresh chalta hai; baqi callers isi promise ka intezar karte hain.
let refreshPromise = null;

function refreshAccessToken(api, extraOptions) {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const result = await rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions);
      const newToken = result.data?.data?.accessToken;
      if (!newToken) return false; // cookie expire/revoke ho chuki: refresh nakaam
      api.dispatch(setAccessToken(newToken));
      return true;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function baseQueryWithReauth(args, api, extraOptions) {
  // Request jis token se bheji, usay yaad rakho (neeche kaam aata hai).
  const tokenUsed = selectAccessToken(api.getState());
  let result = await rawBaseQuery(args, api, extraOptions);

  const isTokenExpired = result.error?.status === 401 && !NO_REFRESH_URLS.includes(getUrl(args));
  if (!isTokenExpired) return result;

  // Agar is dauran koi doosri request pehle hi naya token le aayi, to dobara refresh ki zaroorat nahi: bas naye token se retry.
  const tokenNow = selectAccessToken(api.getState());
  const refreshed = tokenNow && tokenNow !== tokenUsed ? true : await refreshAccessToken(api, extraOptions);

  if (refreshed) {
    result = await rawBaseQuery(args, api, extraOptions); // naye token ke saath dobara
  } else {
    api.dispatch(clearCredentials()); // refresh nakaam: session khatam, user ko login par jana hoga
  }
  return result;
}

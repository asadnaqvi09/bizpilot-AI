// Auth ke endpoints: login, OTP registration (start/verify/resend), logout aur page khulte waqt session restore.
// Server har jawab { data: ... } mein bhejta hai. Login/register/refresh { accessToken, user } dete hain;
// organization aur permissions alag GET /auth/me se aate hain. Isliye har session-banane wala endpoint
// do kaam karta hai: token rakhna, phir /auth/me se poora profile le kar slice mein rakhna.
//
// Ye endpoints `queryFn` use karte hain taake mutation tab hi "mukammal" ho jab profile bhi set ho chuka ho.
// Warna login ke foran baad dashboard par jaate hi ProtectedRoute ko user "unauthenticated" nazar aata.

import { baseApi } from './baseApi.js';
import { clearCredentials, setAccessToken, setProfile } from '../features/auth/authSlice.js';

// Token mil gaya: usay rakho, /auth/me se profile lo, slice mein rakho. Nakaam ho to sab saaf.
async function finishSession(accessToken, { dispatch }, baseQuery) {
  dispatch(setAccessToken(accessToken));
  const meResult = await baseQuery({ url: '/auth/me' });
  if (meResult.error) {
    dispatch(clearCredentials());
    return { error: meResult.error };
  }
  const profile = meResult.data.data; // { user, organization, permissions }
  dispatch(setProfile(profile));
  return { data: profile.user };
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Email + password se login. Kamyab ho to user wapas milta hai.
    login: builder.mutation({
      async queryFn(credentials, api, _extraOptions, baseQuery) {
        const result = await baseQuery({ url: '/auth/login', method: 'POST', body: credentials });
        if (result.error) return { error: result.error };
        return finishSession(result.data.data.accessToken, api, baseQuery);
      },
    }),

    // Registration qadam 1: details bhejo, server email par 4 digit OTP bhejta hai (account abhi nahi banta).
    // Jawab: { email, expiresInSeconds, resendAfterSeconds }
    registerStart: builder.mutation({
      query: (details) => ({ url: '/auth/register', method: 'POST', body: details }),
      transformResponse: (response) => response.data,
    }),

    // Registration qadam 2: OTP check. Sahi ho to server account banata hai aur cookie lagata hai.
    // Yahan token sirf wapas diya jata hai, slice mein NAHI rakha jata: welcome animation ke baad
    // completeRegistration usay rakhta hai (warna GuestRoute animation kaat kar dashboard khol deta).
    registerVerify: builder.mutation({
      async queryFn(body, _api, _extraOptions, baseQuery) {
        const result = await baseQuery({ url: '/auth/register/verify', method: 'POST', body });
        if (result.error) return { error: result.error };
        return { data: { accessToken: result.data.data.accessToken } };
      },
    }),

    // Naya code mangwana (details dobara nahi likhne parte)
    registerResend: builder.mutation({
      query: (body) => ({ url: '/auth/register/resend', method: 'POST', body }),
      transformResponse: (response) => response.data,
    }),

    // Welcome animation ke baad: token rakho aur profile lo (login poora). Phir dashboard.
    completeRegistration: builder.mutation({
      async queryFn(accessToken, api, _extraOptions, baseQuery) {
        return finishSession(accessToken, api, baseQuery);
      },
    }),

    // Page refresh par: token memory se ja chuka hota hai, cookie se naya token lo (refresh), phir profile.
    // Cookie na ho ya expire ho to 401 aata hai: user logged out hi rehta hai.
    restoreSession: builder.mutation({
      async queryFn(_arg, api, _extraOptions, baseQuery) {
        const result = await baseQuery({ url: '/auth/refresh', method: 'POST' });
        if (result.error) {
          api.dispatch(clearCredentials());
          return { error: result.error };
        }
        return finishSession(result.data.data.accessToken, api, baseQuery);
      },
    }),

    // Server par refresh token revoke karta hai. Network fail bhi ho jaye to local session hamesha saaf hoga.
    logout: builder.mutation({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // server tak na pohanche to bhi neeche local logout ho jata hai
        } finally {
          dispatch(clearCredentials());
          dispatch(baseApi.util.resetApiState()); // pichle user ka cache bilkul saaf (doosra user purana data na dekhe)
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterStartMutation,
  useRegisterVerifyMutation,
  useRegisterResendMutation,
  useCompleteRegistrationMutation,
  useLogoutMutation,
} = authApi;

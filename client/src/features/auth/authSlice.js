// Login session ki state (Redux).
// ZAROORI: accessToken sirf memory (Redux) mein rehta hai, localStorage/sessionStorage mein kabhi nahi
// (XSS se chori ka khatra kam). Page refresh par token jata rahta hai; refresh token httpOnly cookie mein hai,
// useAuthBootstrap usi se naya accessToken le kar session wapas laata hai.

import { createSlice } from '@reduxjs/toolkit';

// status ke matlab:
//   'checking'        -> app abhi khuli hai, cookie se session check ho raha hai (is waqt login page par na bhejo)
//   'authenticated'   -> user login hai
//   'unauthenticated' -> login nahi hai
const initialState = {
  status: 'checking',
  accessToken: null,
  user: null,
  organization: null,
  permissions: [],
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Sirf naya token rakho (refresh ke baad). User/org/permissions ko na chhedo.
    setAccessToken(state, action) {
      state.accessToken = action.payload;
    },
    // User ka profile rakho: /auth/me ka jawab { user, organization, permissions }. Isi ke saath user authenticated hota hai.
    setProfile(state, action) {
      const { user, organization, permissions } = action.payload;
      state.user = user;
      state.organization = organization;
      state.permissions = permissions ?? [];
      state.status = 'authenticated';
    },
    // Organization ka naam badla (settings page): sirf organization update karo, baqi session ko na chhedo.
    setOrganization(state, action) {
      state.organization = { ...state.organization, ...action.payload };
    },
    // Logout ya refresh fail: sab kuch saaf, status 'unauthenticated'.
    clearCredentials() {
      return { ...initialState, status: 'unauthenticated' };
    },
  },
});

export const { setAccessToken, setProfile, setOrganization, clearCredentials } = authSlice.actions;
export default authSlice.reducer;

// Selectors: components state ka shape nahi jante, sirf inhe use karte hain.
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectAuthStatus = (state) => state.auth.status;
export const selectCurrentUser = (state) => state.auth.user;
export const selectOrganization = (state) => state.auth.organization;
export const selectPermissions = (state) => state.auth.permissions;

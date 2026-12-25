// Redux store: poori app ki state yahan jama hoti hai. Do hisse hain:
//   auth -> login session (token, user, permissions)
//   api  -> RTK Query ka cache (products, sales, ... sab server ka data)

import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '../api/baseApi.js';
import authReducer from '../features/auth/authSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  // RTK Query ka middleware cache, invalidation aur polling sambhalta hai: iske bina queries kaam nahi karti.
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
});

// Tab/window wapas focus ho ya internet wapas aaye to RTK Query zaroorat par data dobara le aata hai.
setupListeners(store.dispatch);

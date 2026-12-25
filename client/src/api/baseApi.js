// Poori app ka EK hi RTK Query "api". Har module (authApi, productApi, ...) apne endpoints is mein
// `baseApi.injectEndpoints(...)` se jodta hai, isliye cache aur invalidation sab ek jagah rehte hain.

import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery.js';
import { TAG_TYPES } from './tags.js';

export const baseApi = createApi({
  reducerPath: 'api', // store mein ye key (state.api) par rakha jata hai
  baseQuery: baseQueryWithReauth,
  tagTypes: TAG_TYPES,
  endpoints: () => ({}), // khali: endpoints baad mein injectEndpoints se aate hain
});

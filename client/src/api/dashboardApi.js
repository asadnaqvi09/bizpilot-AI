// Dashboard ka endpoint (permission 'dashboard:read'). Hook: useGetDashboardQuery.
// Server ka jawab (sab amounts paisa mein, mahina UTC ke hisaab se):
//   {
//     counts:    { categories, products, suppliers, customers, users, lowStock },
//     thisMonth: { sales: { count, revenue }, purchases: { count, spend } }
//   }
// Sirf completed sales aur received purchases ginti mein aati hain (void/cancelled nahi).

import { baseApi } from './baseApi.js';
import { TAGS } from './tags.js';

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboard: builder.query({
      query: () => '/dashboard',
      transformResponse: (response) => response.data,
      // Sale, purchase, stock ya product badalne par ye tag invalidate hota hai aur dashboard khud dobara aata hai.
      providesTags: [TAGS.Dashboard],
    }),
  }),
});

export const { useGetDashboardQuery } = dashboardApi;

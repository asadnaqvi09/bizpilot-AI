// Organization (business) ke endpoints. Padhna sab roles ('organization:read'), naam badalna sirf owner ('organization:write').
// Sirf name badalta hai; slug stable rehta hai. Hooks: useGetOrganizationQuery, useUpdateOrganizationMutation.

import { baseApi } from './baseApi.js';
import { setOrganization } from '../features/auth/authSlice.js';
import { TAGS } from './tags.js';

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Result: { _id, name, slug, ... }
    getOrganization: builder.query({
      query: () => '/organizations',
      transformResponse: (response) => response.data,
      providesTags: [TAGS.Organization],
    }),

    // arg: { name }
    updateOrganization: builder.mutation({
      query: (body) => ({ url: '/organizations', method: 'PATCH', body }),
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.Organization, TAGS.Audit],
      // Topbar/sidebar auth slice ka organization dikhate hain: naya naam wahan bhi foran lagao.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setOrganization({ name: data.name }));
        } catch {
          // nakaam hua to kuch nahi badalta; error form mein dikhega
        }
      },
    }),
  }),
});

export const { useGetOrganizationQuery, useUpdateOrganizationMutation } = organizationApi;

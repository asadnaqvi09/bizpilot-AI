// Organization (business) ke endpoints. Padhna sab roles ('organization:read'), naam badalna sirf owner ('organization:write').
// Name aur business ki settings (timezone, currency, locale) badalta hai; slug stable rehta hai. Hooks: useGetOrganizationQuery, useUpdateOrganizationMutation.

import { baseApi } from './baseApi.js';
import { setOrganization } from '../features/auth/authSlice.js';
import { TAGS } from './tags.js';

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Result: { _id, name, slug, timezone, currency, locale, ... }
    getOrganization: builder.query({
      query: () => '/organizations',
      transformResponse: (response) => response.data,
      providesTags: [TAGS.Organization],
    }),

    // arg: { name?, timezone?, currency?, locale? } (sirf badli hui fields)
    updateOrganization: builder.mutation({
      query: (body) => ({ url: '/organizations', method: 'PATCH', body }),
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.Organization, TAGS.Audit],
      // Topbar/sidebar aur paise ki shakal auth slice ke organization se chalte hain: nayi values wahan bhi foran lagao.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            setOrganization({ name: data.name, timezone: data.timezone, currency: data.currency, locale: data.locale }),
          );
        } catch {
          // nakaam hua to kuch nahi badalta; error form mein dikhega
        }
      },
    }),
  }),
});

export const { useGetOrganizationQuery, useUpdateOrganizationMutation } = organizationApi;

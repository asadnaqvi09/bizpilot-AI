// Audit log ka endpoint: "kis ne kya kiya" ki history (sirf 'audit:read' wale: owner aur admin).
// Hook: useGetAuditLogsQuery. args: { page, limit }. Result: { items, pagination }.
// Har item: { action ('sale.create', 'user.update', ...), entity, entityId, userId, metadata, createdAt }.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

export const auditApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAuditLogs: builder.query({
      query: (params) => ({ url: '/audit', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      // Har write (sale, user, product, ...) Audit tag invalidate karta hai, isliye ye list khud taaza ho jati hai.
      providesTags: [TAGS.Audit],
    }),
  }),
});

export const { useGetAuditLogsQuery } = auditApi;

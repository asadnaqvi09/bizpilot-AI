// Documents ke endpoints (server route /documents).
// Hooks: useGetDocumentsQuery, useUploadDocumentMutation, useDeleteDocumentMutation, useSearchDocumentsMutation.
// Server ke jawab:
//   GET    /documents         -> { data: [{ id, filename, fileType, sizeBytes, status, chunkCount, partCount, uploadedBy, createdAt }], pagination }
//   POST   /documents         -> { data: {...document} }   (form-data, field ka naam: file)
//   DELETE /documents/:id     -> { data: { deleted: true } }
//   GET    /documents/search?q=... -> { data: [{ documentId, filename, label, text, score }] }
// Upload aur search dono AI ki roz ki limit mein 1 request ginte hain, is liye AiUsage tag invalidate hota hai.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

const LIST = { type: TAGS.Document, id: 'LIST' };

export const documentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // args: { page, limit }. Result: { items, pagination }
    getDocuments: builder.query({
      query: (params) => ({ url: '/documents', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: [LIST],
    }),

    // arg = File (browser ki). FormData par content-type browser khud lagata hai (boundary ke saath).
    uploadDocument: builder.mutation({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/documents', method: 'POST', body };
      },
      transformResponse: (response) => response.data,
      invalidatesTags: [LIST, TAGS.AiUsage, TAGS.Audit],
    }),

    // arg = document id
    deleteDocument: builder.mutation({
      query: (id) => ({ url: `/documents/${id}`, method: 'DELETE' }),
      invalidatesTags: [LIST, TAGS.Audit],
    }),

    // arg = sawal (text). Mutation is liye ke har dafa nayi search chale (cache na ho) aur limit ka hisaab badle.
    searchDocuments: builder.mutation({
      query: (q) => ({ url: '/documents/search', method: 'GET', params: { q } }),
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.AiUsage],
    }),
  }),
});

export const {
  useGetDocumentsQuery,
  useUploadDocumentMutation,
  useDeleteDocumentMutation,
  useSearchDocumentsMutation,
} = documentApi;

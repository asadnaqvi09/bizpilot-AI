// AI ke endpoints (server route /ai, permission 'ai:use').
// Hooks: useGetAiUsageQuery, useGetConversationsQuery, useGetConversationMessagesQuery,
//        useSendMessageMutation, useDeleteConversationMutation.
// Server ke jawab:
//   POST /ai/chat                 -> { data: { conversationId, reply: { id, content, createdAt }, toolsUsed } }
//   GET  /ai/usage                -> { data: { day, user: { used, limit, ... }, org: { used, limit, ... } } }
//   GET  /ai/conversations        -> { data: [{ id, title, lastMessageAt }], pagination }
//   GET  /ai/conversations/:id/messages -> { data: [{ id, role, content, toolsUsed, createdAt }] }
//   DELETE /ai/conversations/:id  -> { data: { deleted: true } }
// Yahan ki records mein id ka field `id` hai (`_id` nahi).

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

const LIST = { type: TAGS.AiConversation, id: 'LIST' };

export const aiApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Aaj ki limit: "12 / 50 requests use hui"
    getAiUsage: builder.query({
      query: () => '/ai/usage',
      transformResponse: (response) => response.data,
      providesTags: [TAGS.AiUsage],
    }),

    // Purani chats ki list (sidebar). args: { page, limit }
    getConversations: builder.query({
      query: (params) => ({ url: '/ai/conversations', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: [LIST],
    }),

    // Ek chat ke messages. arg = conversation id
    getConversationMessages: builder.query({
      query: (id) => `/ai/conversations/${id}/messages`,
      transformResponse: (response) => response.data,
      providesTags: (_result, _error, id) => [{ type: TAGS.AiConversation, id }],
    }),

    // Naya sawal. arg = { message, conversationId? } (conversationId na ho to nayi chat banti hai).
    // Cache mein jawab jodne ka kaam useChat hook karta hai (features/ai/hooks/useChat.js).
    sendMessage: builder.mutation({
      query: ({ message, conversationId }) => ({
        url: '/ai/chat',
        method: 'POST',
        body: conversationId ? { message, conversationId } : { message },
      }),
      transformResponse: (response) => response.data,
      // Chat ki list (nayi chat/naya waqt) aur limit ka counter dobara aayein (nakaam hone par bhi: limit wapas hoti hai)
      invalidatesTags: [LIST, TAGS.AiUsage],
    }),

    deleteConversation: builder.mutation({
      query: (id) => ({ url: `/ai/conversations/${id}`, method: 'DELETE' }),
      invalidatesTags: [LIST],
    }),
  }),
});

export const {
  useGetAiUsageQuery,
  useGetConversationsQuery,
  useGetConversationMessagesQuery,
  useSendMessageMutation,
  useDeleteConversationMutation,
} = aiApi;

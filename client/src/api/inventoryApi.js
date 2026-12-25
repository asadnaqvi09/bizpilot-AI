// Inventory (stock) ke endpoints: movements ki history aur manual stock adjustment.
// Stock sirf server badalta hai (sale, purchase ya adjustment se); client kabhi product.stock seedha edit nahi karta.
// Hooks: useGetStockMovementsQuery, useAdjustStockMutation.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Stock movements ki list (naya pehle). args: { page, limit, productId } (productId se ek product ki history).
    // Result: { items, pagination }. Har item mein quantityChange, quantityBefore, quantityAfter, reason hota hai.
    getStockMovements: builder.query({
      query: (params) => ({ url: '/inventory', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: [{ type: TAGS.Inventory, id: 'LIST' }],
    }),

    // Manual adjustment (maal toota, ginti theek karni, ...). arg: { productId, quantityChange, reason }.
    // quantityChange + ho to stock barhta hai, - ho to ghatta hai (0 nahi ho sakta). Stock se zyada ghatana 409 deta hai.
    // Result: { productId, stock (naya), movement }.
    adjustStock: builder.mutation({
      query: (body) => ({ url: '/inventory/adjustments', method: 'POST', body }),
      transformResponse: (response) => response.data,
      // Stock badla: product ki list, movements, dashboard (low stock) aur audit sab purane ho gaye
      invalidatesTags: [TAGS.Product, TAGS.Inventory, TAGS.Dashboard, TAGS.Audit],
    }),
  }),
});

export const { useGetStockMovementsQuery, useAdjustStockMutation } = inventoryApi;

// Purchases ke endpoints. Purchase create karne par server stock barhata hai aur product ka costPrice (last cost)
// bhi update karta hai. Har item ke saath unitCost (paisa mein, integer) jata hai: purchase mein price supplier se aata hai.
// Purchase delete nahi hoti, sirf cancel hoti hai (cancel final hai). Cancel ke liye 'purchase:cancel' permission chahiye.
// Hooks: useGetPurchasesQuery, useGetPurchaseQuery, useCreatePurchaseMutation, useCancelPurchaseMutation.

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

// Purchase se stock, product (costPrice) aur dashboard badalte hain.
const AFFECTED_BY_PURCHASE = [TAGS.Product, TAGS.Inventory, TAGS.Dashboard];

export const purchaseApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, {
      path: '/purchases',
      tag: TAGS.Purchase,
      alsoInvalidate: AFFECTED_BY_PURCHASE,
    });

    return {
      // args: { page, limit }. Result: { items, pagination }
      getPurchases: crud.list,

      // Ek purchase (items ke saath). arg: id
      getPurchase: crud.get,

      // Nayi purchase. arg: { supplierId?, items: [{ productId, quantity, unitCost }], notes? }
      createPurchase: crud.create,

      // Purchase cancel: jo stock aaya tha wapas ghatta hai (stock kam ho to server 409 deta hai). arg: id
      cancelPurchase: builder.mutation({
        query: (id) => ({ url: `/purchases/${id}`, method: 'PATCH', body: { status: 'cancelled' } }),
        transformResponse: (response) => response.data,
        invalidatesTags: (_result, _error, id) => [
          { type: TAGS.Purchase, id },
          { type: TAGS.Purchase, id: 'LIST' },
          ...AFFECTED_BY_PURCHASE,
          TAGS.Audit,
        ],
      }),
    };
  },
});

export const { useGetPurchasesQuery, useGetPurchaseQuery, useCreatePurchaseMutation, useCancelPurchaseMutation } =
  purchaseApi;

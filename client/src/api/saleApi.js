// Sales ke endpoints. Sale create karne par server khud stock ghatata hai aur price DB se leta hai;
// client sirf productId + quantity bhejta hai (price client se kabhi nahi jata, taake koi price na badal sake).
// Sale delete nahi hoti, sirf void hoti hai (void final hai, wapas nahi hoti). Void ke liye 'sale:void' permission chahiye.
// Hooks: useGetSalesQuery, useGetSaleQuery, useCreateSaleMutation, useVoidSaleMutation.

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

// Sale se stock, product list aur dashboard badalte hain, isliye ye sab sale ke baad purane ho jate hain.
const AFFECTED_BY_SALE = [TAGS.Product, TAGS.Inventory, TAGS.Dashboard];

export const saleApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    // list aur get wohi generic wale. create mein stock wale tags bhi invalidate karwate hain.
    const crud = createCrudEndpoints(builder, { path: '/sales', tag: TAGS.Sale, alsoInvalidate: AFFECTED_BY_SALE });

    return {
      // args: { page, limit }. Result: { items, pagination }
      getSales: crud.list,

      // Ek sale (items ke saath). arg: id
      getSale: crud.get,

      // Nayi sale. arg: { customerId?, items: [{ productId, quantity }], notes? }
      // Stock kam ho to server 409 'Insufficient stock' deta hai.
      createSale: crud.create,

      // Sale void: stock wapas aata hai. arg: id. Doosri dafa void ya restore karne par server 409 deta hai.
      voidSale: builder.mutation({
        query: (id) => ({ url: `/sales/${id}`, method: 'PATCH', body: { status: 'void' } }),
        transformResponse: (response) => response.data,
        invalidatesTags: (_result, _error, id) => [
          { type: TAGS.Sale, id },
          { type: TAGS.Sale, id: 'LIST' },
          ...AFFECTED_BY_SALE,
          TAGS.Audit,
        ],
      }),
    };
  },
});

export const { useGetSalesQuery, useGetSaleQuery, useCreateSaleMutation, useVoidSaleMutation } = saleApi;

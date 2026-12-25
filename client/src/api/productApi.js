// Product ke endpoints (server route /products). Asli kaam createCrudEndpoints (helpers.js) karta hai.
// Hooks ke naam: useGetProductsQuery (list), useGetProductQuery (ek record), useCreateProductMutation, useUpdateProductMutation, useDeleteProductMutation.
// list ke args: { page, limit, search, categoryId, isActive, lowStock }. Update ka arg: { id, ...badli hui fields }. Delete ka arg: id.
// Prices paisa (integer) mein hain. Product badalne par Dashboard (low stock) bhi dobara aata hai.

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, {
      path: '/products',
      tag: TAGS.Product,
      alsoInvalidate: [TAGS.Dashboard],
    });
    return {
      getProducts: crud.list,
      getProduct: crud.get,
      createProduct: crud.create,
      updateProduct: crud.update,
      deleteProduct: crud.remove,
    };
  },
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = productApi;

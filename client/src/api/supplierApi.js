// Supplier ke endpoints (server route /suppliers). Asli kaam createCrudEndpoints (helpers.js) karta hai.
// Hooks ke naam: useGetSuppliersQuery (list), useGetSupplierQuery (ek record), useCreateSupplierMutation, useUpdateSupplierMutation, useDeleteSupplierMutation.
// list ke args: { page, limit, search }. Update ka arg: { id, ...badli hui fields }. Delete ka arg: id.
// Jis supplier ki purchase history ho wo delete nahi hota (server 409 deta hai).

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

export const supplierApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, { path: '/suppliers', tag: TAGS.Supplier });
    return {
      getSuppliers: crud.list,
      getSupplier: crud.get,
      createSupplier: crud.create,
      updateSupplier: crud.update,
      deleteSupplier: crud.remove,
    };
  },
});

export const {
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
} = supplierApi;

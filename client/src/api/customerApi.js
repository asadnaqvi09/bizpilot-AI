// Customer ke endpoints (server route /customers). Asli kaam createCrudEndpoints (helpers.js) karta hai.
// Hooks ke naam: useGetCustomersQuery (list), useGetCustomerQuery (ek record), useCreateCustomerMutation, useUpdateCustomerMutation, useDeleteCustomerMutation.
// list ke args: { page, limit, search }. Update ka arg: { id, ...badli hui fields }. Delete ka arg: id.
// Jis customer ki sale history ho wo delete nahi hota (server 409 deta hai).

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

export const customerApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, { path: '/customers', tag: TAGS.Customer });
    return {
      getCustomers: crud.list,
      getCustomer: crud.get,
      createCustomer: crud.create,
      updateCustomer: crud.update,
      deleteCustomer: crud.remove,
    };
  },
});

export const {
  useGetCustomersQuery,
  useGetCustomerQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
} = customerApi;

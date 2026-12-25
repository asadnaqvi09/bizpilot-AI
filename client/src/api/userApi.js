// Users ke endpoints (permission 'user:read' / 'user:write'). Asli kaam createCrudEndpoints (helpers.js) karta hai.
// Hooks: useGetUsersQuery (list, args { page, limit, search }), useGetUserQuery, useCreateUserMutation,
//        useUpdateUserMutation, useDeactivateUserMutation.
//
// Server ke rules (UI mein bhi yahi dikhane chahiye):
//   - create/update ki body: { name, email, password (kam az kam 12 chars), role: 'admin' | 'manager' | 'staff', isActive }
//   - owner role yahan se nahi banta (sirf register par). Owner/admin ko sirf owner manage kar sakta hai.
//   - DELETE asal mein "deactivate" hai (user hat'ta nahi, isActive false hota hai aur uske saare sessions band).
//     Dobara chalu karne ke liye updateUser({ id, isActive: true }).
//   - Password hash kabhi response mein nahi aata.

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

export const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, { path: '/users', tag: TAGS.User });
    return {
      getUsers: crud.list,
      getUser: crud.get,
      createUser: crud.create,
      updateUser: crud.update,
      deactivateUser: crud.remove, // server par DELETE = deactivate
    };
  },
});

export const {
  useGetUsersQuery,
  useGetUserQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeactivateUserMutation,
} = userApi;

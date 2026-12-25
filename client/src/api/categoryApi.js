// Category ke endpoints (server route /categories). Asli kaam createCrudEndpoints (helpers.js) karta hai.
// Hooks ke naam: useGetCategoriesQuery (list), useGetCategoryQuery (ek record), useCreateCategoryMutation, useUpdateCategoryMutation, useDeleteCategoryMutation.
// list ke args: { page, limit, search }. Update ka arg: { id, ...badli hui fields }. Delete ka arg: id.
// Category ke saath products ka cache nahi badalta: product sirf categoryId rakhta hai.

import { baseApi } from './baseApi.js';
import { createCrudEndpoints } from './helpers.js';
import { TAGS } from './tags.js';

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const crud = createCrudEndpoints(builder, { path: '/categories', tag: TAGS.Category });
    return {
      getCategories: crud.list,
      getCategory: crud.get,
      createCategory: crud.create,
      updateCategory: crud.update,
      deleteCategory: crud.remove,
    };
  },
});

export const {
  useGetCategoriesQuery,
  useGetCategoryQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoryApi;

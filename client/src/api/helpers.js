// RTK Query ke shared helpers. Teen cheezein:
//   1. getErrorMessage / getFieldErrors : server ya network ke error ko user ke liye saaf message mein badalna
//   2. cleanParams                      : query string se khali values hatana
//   3. createCrudEndpoints              : category/product/supplier/customer ke ek jaise 5 endpoints ek jagah se banana
//
// Server ke error ka shape: { error: 'message', details?: [zod issues] }. RTK Query usay `error.data` mein rakhta hai.
// Server ke list ka shape:  { data: [...], pagination: { page, limit, total, pages } }.
// Baqi jawab:               { data: {...} }. Delete par 204 (kuch nahi).

import { TAGS } from './tags.js';

// ---------------------------------------------------------------------------------------------------------------
// 1. Error helpers
// ---------------------------------------------------------------------------------------------------------------

// Kisi bhi error se user ko dikhane layak ek message. Toast ya form ke upar error ke liye.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  // Network ka masla: server band hai ya internet nahi (server tak request pohanchi hi nahi)
  if (error.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your connection and try again.';
  if (error.status === 'TIMEOUT_ERROR') return 'The request took too long. Please try again.';
  if (error.status === 'PARSING_ERROR') return 'Unexpected response from the server.';

  // Server ne jo message bheja (jaise 'Invalid email or password', 'You have reached your daily AI limit ...')
  if (typeof error.data?.error === 'string') return error.data.error;

  // Rate limiter (bohat zyada requests): body JSON na ho to bhi message theek rahe
  if (error.status === 429) return 'Too many requests. Please wait a moment and try again.';

  // queryFn mein khud phenka hua error
  if (typeof error.message === 'string' && error.message) return error.message;

  return fallback;
}

// Zod validation error (400) ko form ke fields ke hisaab se alag karta hai.
// Misal: details = [{ path: ['body', 'name'], message: 'Too small' }]  ->  { name: 'Too small' }
// react-hook-form mein `setError(field, { message })` ke liye kaam aata hai. Har field ka pehla message rakhta hai.
export function getFieldErrors(error) {
  const details = error?.data?.details;
  if (!Array.isArray(details)) return {};

  const fieldErrors = {};
  for (const issue of details) {
    // path ka pehla hissa 'body'/'query'/'params' hota hai: use hata do, baqi ko '.' se jodo
    const path = Array.isArray(issue.path) ? issue.path.slice(1).join('.') : '';
    if (path && !(path in fieldErrors)) fieldErrors[path] = issue.message;
  }
  return fieldErrors;
}

// Form submit nakaam hone par errors dikhane ka ek jaisa tareeqa (har dialog mein yehi use hota hai):
//   - server ne jis field ko ghalat kaha usay us field ke neeche dikhao (`fields` mein se jo form mein hain)
//   - koi field nahi mili (jaise 409 'already exists' ya network error) to poore form ke upar dikhao
export function applyFormError(error, { fields, setError, setFormError }) {
  const matched = Object.entries(getFieldErrors(error)).filter(([field]) => fields.includes(field));
  matched.forEach(([field, message]) => setError(field, { message }));
  setFormError(matched.length === 0 ? getErrorMessage(error) : '');
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Query params
// ---------------------------------------------------------------------------------------------------------------

// undefined, null aur '' wali values hata deta hai. Warna khali search (?search=) server par 400 deti hai.
// Booleans (true/false) fetchBaseQuery khud 'true'/'false' text bana deta hai, server yehi chahta hai.
export function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Ek jaisa CRUD
// ---------------------------------------------------------------------------------------------------------------

// Category, Product, Supplier, Customer ke server routes bilkul ek jaise hain, to endpoints bhi ek jagah se bante hain.
//   path          : server ka route, jaise '/products'
//   tag           : cache tag (TAGS.Product)
//   alsoInvalidate: write ke baad aur kaun se tags purane ho jate hain (jaise product badle to Dashboard)
//
// Cache ka usool: har list "LIST" tag aur apne har item ke tag (id) provide karti hai.
//   Naya record banao  -> LIST invalidate (list dobara aaye)
//   Record badlo/hatao -> us ka id + LIST invalidate
// Server har write par audit row bhi likhta hai, isliye Audit tag bhi invalidate hota hai.
export function createCrudEndpoints(builder, { path, tag, alsoInvalidate = [] }) {
  const listTag = { type: tag, id: 'LIST' };

  // Write ke baad jin tags ko purana maan-na hai
  const staleTags = (id) => [...(id ? [{ type: tag, id }] : []), listTag, ...alsoInvalidate, TAGS.Audit];

  return {
    // Page ka list: args { page, limit, search, ...filters }. Result: { items, pagination }
    // Server ke records mein id ka field `_id` hai (mongoose lean), `id` nahi.
    list: builder.query({
      query: (params) => ({ url: path, params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: (result) =>
        result ? [...result.items.map((item) => ({ type: tag, id: item._id })), listTag] : [listTag],
    }),

    // Ek record: arg = id
    get: builder.query({
      query: (id) => `${path}/${id}`,
      transformResponse: (response) => response.data,
      providesTags: (_result, _error, id) => [{ type: tag, id }],
    }),

    // Naya record: arg = form ka data
    create: builder.mutation({
      query: (body) => ({ url: path, method: 'POST', body }),
      transformResponse: (response) => response.data,
      invalidatesTags: () => staleTags(),
    }),

    // Record badalna: arg = { id, ...badli hui fields }. Server PATCH hai, to sirf badli hui fields bhejo.
    update: builder.mutation({
      query: ({ id, ...changes }) => ({ url: `${path}/${id}`, method: 'PATCH', body: changes }),
      transformResponse: (response) => response.data,
      invalidatesTags: (_result, _error, { id }) => staleTags(id),
    }),

    // Record hatana: arg = id. Server 204 deta hai. History wale records par 409 aata hai (cache tab nahi badalta).
    remove: builder.mutation({
      query: (id) => ({ url: `${path}/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => staleTags(id),
    }),
  };
}

// Invoice scan (tasveer se invoice padhna) ke endpoints. Server route: /invoice-scans.
// 'invoice:read' dekhne ke liye, 'invoice:write' upload/discard/convert ke liye (owner, admin, manager).
// Hooks:
//   useGetInvoiceScansQuery({ page, limit })        -> { items, pagination }
//   useGetInvoiceScanQuery(id)                      -> scan + lookups { products: [{id,name,sku}], suppliers: [{id,name}] }
//   useUploadInvoiceMutation(file)                  -> scan  (AI ki roz ki limit mein 1 request ginta hai)
//   useDiscardInvoiceScanMutation(id)
//   useConvertInvoiceScanMutation({ id, supplierId?, notes?, items: [{ productId, quantity, unitCost }] }) -> { scan, purchaseId }
// Scan: { id, status (review|converting|converted|discarded), fileName, supplierName, supplierId, invoiceNumber, invoiceDate,
//         extractedTotal, warnings[], purchaseId, items: [{ description, quantity, unitCost, lineTotal, productId, matchScore }] }
// Amounts minor unit mein. Convert se purchase banti hai, stock badhta hai, is liye baqi tags bhi invalidate hote hain.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

export const invoiceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInvoiceScans: builder.query({
      query: (params) => ({ url: '/invoice-scans', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: [TAGS.InvoiceScan],
    }),
    getInvoiceScan: builder.query({
      query: (id) => `/invoice-scans/${id}`,
      transformResponse: (response) => response.data,
      providesTags: (result, error, id) => [{ type: TAGS.InvoiceScan, id }],
    }),
    // arg = File (browser ki)
    uploadInvoice: builder.mutation({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/invoice-scans', method: 'POST', body };
      },
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.InvoiceScan, TAGS.AiUsage, TAGS.Audit],
    }),
    discardInvoiceScan: builder.mutation({
      query: (id) => ({ url: `/invoice-scans/${id}/discard`, method: 'POST' }),
      invalidatesTags: [TAGS.InvoiceScan, TAGS.Audit],
    }),
    convertInvoiceScan: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/invoice-scans/${id}/convert`, method: 'POST', body }),
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.InvoiceScan, TAGS.Purchase, TAGS.Product, TAGS.Inventory, TAGS.Dashboard, TAGS.Audit],
    }),
  }),
});

export const {
  useGetInvoiceScansQuery,
  useGetInvoiceScanQuery,
  useUploadInvoiceMutation,
  useDiscardInvoiceScanMutation,
  useConvertInvoiceScanMutation,
} = invoiceApi;

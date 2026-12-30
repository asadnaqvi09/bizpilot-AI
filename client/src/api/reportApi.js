// Reports ke endpoints (server route /reports, permission 'report:read': owner, admin, manager).
// Hooks: useGetReportOverviewQuery, useGetSalesTrendQuery, useGetReportTopProductsQuery, useGetReportCategoriesQuery,
//        useGetReportCustomersQuery, useGetStockValuationQuery, useExportReportMutation.
// Sab amounts paisa (minor unit) mein aate hain, dikhane ke liye lib/money.js ka formatPaisa. args: { fromDate, toDate } (YYYY-MM-DD).
// Server ke jawab (data ke andar):
//   overview     : { range, previousRange, current: {salesCount, unitsSold, revenue, cogs, grossProfit, marginPercent,
//                    estimatedSharePercent, averageSale, purchaseSpend, purchaseCount}, previous, changePercent }
//   sales-trend  : { range, interval: 'day' | 'month', rows: [{ period, sales, units, revenue, cogs, profit, marginPercent, ... }] }
//   top-products : { range, sortBy, rows: [{ productId, name, units, revenue, cogs, profit, marginPercent, estimatedSharePercent }] }
//   categories / customers : { range, rows: [...] } (customers mein sales ki ginti bhi)
//   stock        : { totals: {...}, byCategory: [...] }
// "estimatedSharePercent" = revenue ka wo hissa jis ki cost pakki nahi (purani sales / jis product ki cost 0 thi).
// Sale, purchase ya stock badalne par Dashboard tag invalidate hota hai, isi se reports bhi khud taaza ho jati hain.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

const PROVIDES = [TAGS.Dashboard, TAGS.Organization]; // organization ka timezone badle to bhi dobara aayen

const read = (path) => ({
  query: (args) => ({ url: `/reports/${path}`, params: cleanParams(args) }),
  transformResponse: (response) => response.data,
  providesTags: PROVIDES,
});

// CSV text hai, JSON nahi. Error ka jawab JSON hota hai, usay parse kar dete hain taake getErrorMessage kaam kare.
async function csvResponse(response) {
  const text = await response.text();
  if (response.ok) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export const reportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getReportOverview: builder.query(read('overview')),
    getSalesTrend: builder.query(read('sales-trend')),
    getReportTopProducts: builder.query(read('top-products')), // + sortBy: revenue | profit | quantity, limit
    getReportCategories: builder.query(read('categories')),
    getReportCustomers: builder.query(read('customers')),
    getStockValuation: builder.query({
      query: () => '/reports/stock',
      transformResponse: (response) => response.data,
      providesTags: PROVIDES,
    }),

    // args: { report: 'sales-trend' | 'top-products' | 'categories' | 'customers' | 'stock', fromDate?, toDate? }
    // Jawab: CSV ka text. Download ka kaam page karta hai (lib/download.js).
    exportReport: builder.mutation({
      query: (args) => ({
        url: '/reports/export',
        method: 'GET',
        params: cleanParams(args),
        responseHandler: csvResponse,
      }),
      invalidatesTags: [TAGS.Audit], // server export ki audit row likhta hai
    }),
  }),
});

export const {
  useGetReportOverviewQuery,
  useGetSalesTrendQuery,
  useGetReportTopProductsQuery,
  useGetReportCategoriesQuery,
  useGetReportCustomersQuery,
  useGetStockValuationQuery,
  useExportReportMutation,
} = reportApi;

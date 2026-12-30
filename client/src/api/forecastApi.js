// Forecast (demand + reorder) ka endpoint. 'forecast:read' chahiye (owner, admin, manager).
// Hook: useGetForecastQuery({ leadTimeDays, safetyDays, coverDays, status?, search? })
// Result: { today, horizonDays, params, summary: { products, outOfStock, reorderNow, reorderSoon, overstock, suggestedOrderCost },
//           total, rows: [{ productId, name, sku, stock, dailyRate, forecastUnits, trendPercent, daysOfStock, stockoutDay,
//                           status, confidence, suggestedQty, estimatedCost }] }   (estimatedCost minor unit mein)
// Sale/purchase/stock badalte hi Dashboard tag invalidate hota hai, isliye ye khud taaza ho jata hai.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

export const forecastApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getForecast: builder.query({
      query: (params) => ({ url: '/forecast', params: cleanParams(params) }),
      transformResponse: (response) => response.data,
      providesTags: [TAGS.Dashboard],
    }),
  }),
});

export const { useGetForecastQuery } = forecastApi;

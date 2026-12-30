// Alerts (anomaly detection) ke endpoints. Dekhne ke liye 'anomaly:read', badalne/scan ke liye 'anomaly:write'.
// Hooks:
//   useGetAnomaliesQuery({ page, limit, status })  status: open | acknowledged | dismissed | all. Result: { items, pagination }
//   useGetAnomalySummaryQuery()                    Result: { open, critical }  (dashboard card)
//   useScanAnomaliesMutation()                     "Check now": abhi scan chalata hai. Result: { found, created }
//   useUpdateAnomalyMutation()                     { id, status }
// Har alert: { _id, rule, severity, title, day, entity, metrics, status }. Amounts metrics mein minor unit mein hain.

import { baseApi } from './baseApi.js';
import { cleanParams } from './helpers.js';
import { TAGS } from './tags.js';

export const anomalyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnomalies: builder.query({
      query: (params) => ({ url: '/anomalies', params: cleanParams(params) }),
      transformResponse: (response) => ({ items: response.data, pagination: response.pagination }),
      providesTags: [TAGS.Anomaly],
    }),
    getAnomalySummary: builder.query({
      query: () => '/anomalies/summary',
      transformResponse: (response) => response.data,
      providesTags: [TAGS.Anomaly],
    }),
    scanAnomalies: builder.mutation({
      query: () => ({ url: '/anomalies/scan', method: 'POST' }),
      transformResponse: (response) => response.data,
      invalidatesTags: [TAGS.Anomaly],
    }),
    updateAnomaly: builder.mutation({
      query: ({ id, status }) => ({ url: `/anomalies/${id}`, method: 'PATCH', body: { status } }),
      invalidatesTags: [TAGS.Anomaly, TAGS.Audit],
    }),
  }),
});

export const { useGetAnomaliesQuery, useGetAnomalySummaryQuery, useScanAnomaliesMutation, useUpdateAnomalyMutation } =
  anomalyApi;

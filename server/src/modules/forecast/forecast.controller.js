// Forecast ka handler.

import { getForecast } from './forecast.service.js';

export const forecastController = {
  get: async (req, res) => res.json({ data: await getForecast(req.auth.orgId, req.validated.query) }),
};

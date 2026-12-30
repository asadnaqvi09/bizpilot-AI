// GET /dashboard ka handler.

import { getDashboard } from './dashboard.service.js';

export const dashboardController = {
  get: async (req, res) => res.json({ data: await getDashboard(req.auth.orgId, req.auth.role) }),
};

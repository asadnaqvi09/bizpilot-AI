// Alerts ke handlers.

import * as service from './anomaly.service.js';

export const anomalyController = {
  list: async (req, res) => res.json(await service.listAnomalies(req.auth.orgId, req.validated.query)),
  summary: async (req, res) => res.json({ data: await service.getAnomalySummary(req.auth.orgId) }),
  scan: async (req, res) => res.json({ data: await service.scanNow(req.auth.orgId) }),
  update: async (req, res) =>
    res.json({
      data: await service.updateAnomalyStatus(
        req.auth.orgId,
        req.validated.params.id,
        req.validated.body.status,
        req.auth.userId,
      ),
    }),
};

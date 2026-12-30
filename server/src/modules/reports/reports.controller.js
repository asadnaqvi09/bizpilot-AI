// Reports ke handlers. Sab GET hain, authorize 'report:read' route par lagti hai.

import { recordAudit } from '../audit/audit.service.js';
import { buildExport } from './reports.export.js';
import * as reports from './reports.service.js';

const handle = (fn) => async (req, res) => res.json({ data: await fn(req.auth.orgId, req.validated.query) });

export const reportsController = {
  overview: handle(reports.getOverview),
  salesTrend: handle(reports.getSalesTrend),
  topProducts: handle(reports.getTopProducts),
  categories: handle(reports.getCategories),
  customers: handle(reports.getCustomers),
  stock: async (req, res) => res.json({ data: await reports.getStockValuation(req.auth.orgId) }),

  export: async (req, res) => {
    const { filename, csv } = await buildExport(req.auth.orgId, req.validated.query);
    await recordAudit({
      orgId: req.auth.orgId,
      userId: req.auth.userId,
      action: 'report.export',
      entity: 'Report',
      metadata: { report: req.validated.query.report },
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  },
};

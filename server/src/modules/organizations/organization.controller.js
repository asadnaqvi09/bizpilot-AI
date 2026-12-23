// GET/PATCH /organizations ka handler. Update par audit row.

import { recordAudit } from '../audit/audit.service.js';
import * as organizationService from './organization.service.js';

export const organizationController = {
  get: async (req, res) => res.json({ data: await organizationService.getOrganization(req.auth.orgId) }),
  update: async (req, res) => {
    const data = await organizationService.updateOrganization(req.auth.orgId, req.validated.body);
    await recordAudit({
      orgId: req.auth.orgId,
      userId: req.auth.userId,
      action: 'organization.update',
      entity: 'Organization',
      entityId: data._id,
      metadata: { fields: Object.keys(req.validated.body) },
    });
    res.json({ data });
  },
};

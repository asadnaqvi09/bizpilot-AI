// Generic controller: list/get/create/update/remove + audit. Category, Product, Supplier, Customer ise reuse karte hain.
// entity na do to audit skip (sales/purchases apni audit service mein likhte hain).

import { recordAudit } from '../audit/audit.service.js';

export function createCrudController(service, entity) {
  const audit = (req, action, entityId, metadata) => {
    if (!entity) return undefined;
    return recordAudit({
      orgId: req.auth.orgId,
      userId: req.auth.userId,
      action: `${entity.toLowerCase()}.${action}`,
      entity,
      entityId,
      metadata,
    });
  };

  return {
    list: async (req, res) => res.json(await service.list(req.auth.orgId, req.validated.query)),
    get: async (req, res) => res.json({ data: await service.get(req.auth.orgId, req.validated.params.id) }),
    create: async (req, res) => {
      const data = await service.create(req.auth.orgId, req.validated.body);
      await audit(req, 'create', data._id);
      res.status(201).json({ data });
    },
    update: async (req, res) => {
      const data = await service.update(req.auth.orgId, req.validated.params.id, req.validated.body);
      // Sirf field ke naam log hote hain, values nahi (private data audit mein nahi jana chahiye).
      await audit(req, 'update', data._id, { fields: Object.keys(req.validated.body) });
      res.json({ data });
    },
    remove: async (req, res) => {
      await service.remove(req.auth.orgId, req.validated.params.id);
      await audit(req, 'delete', req.validated.params.id);
      res.status(204).end();
    },
  };
}

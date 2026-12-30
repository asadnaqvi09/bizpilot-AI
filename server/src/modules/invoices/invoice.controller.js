// Invoice scan ke handlers.

import * as service from './invoice.service.js';

export const invoiceController = {
  create: async (req, res) =>
    res.status(201).json({ data: await service.createScan({ auth: req.auth, file: req.file }) }),
  list: async (req, res) => res.json(await service.listScans(req.auth, req.validated.query)),
  get: async (req, res) => res.json({ data: await service.getScan(req.auth, req.validated.params.id) }),
  discard: async (req, res) => res.json({ data: await service.discardScan(req.auth, req.validated.params.id) }),
  convert: async (req, res) =>
    res.status(201).json({ data: await service.convertScan(req.auth, req.validated.params.id, req.validated.body) }),
};

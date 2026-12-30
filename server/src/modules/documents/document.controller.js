// Documents ka HTTP layer.

import * as documentService from './document.service.js';

export const documentController = {
  upload: async (req, res) =>
    res.status(201).json({ data: await documentService.uploadDocument({ auth: req.auth, file: req.file }) }),
  list: async (req, res) => res.json(await documentService.listDocuments(req.auth, req.validated.query)),
  remove: async (req, res) =>
    res.json({ data: await documentService.deleteDocument(req.auth, req.validated.params.id) }),
  search: async (req, res) =>
    res.json({ data: await documentService.searchDocumentChunks(req.auth, req.validated.query.q) }),
};
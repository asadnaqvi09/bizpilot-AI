// /documents: POST (upload), GET (list), DELETE /:id.

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { documentController } from './document.controller.js';
import { aiRateLimiter, uploadRateLimiter } from '../../middleware/rateLimiters.js';
import { documentIdSchema, listDocumentsSchema, searchDocumentsSchema } from './document.schema.js';
import { uploadDocument } from './upload.middleware.js';

const router = Router();
router.use(authenticate);

// Order maayne rakhta hai: login -> ijazat -> upload ki hadd -> file lena -> kaam
router.post('/', requirePermission('document:write'), uploadRateLimiter, uploadDocument, documentController.upload);
router.get('/', requirePermission('document:read'), validate(listDocumentsSchema), documentController.list);
router.get(
  '/search',
  requirePermission('document:read'),
  aiRateLimiter,
  validate(searchDocumentsSchema),
  documentController.search,
);
router.delete(
  '/:id',
  requirePermission('document:write'),
  validate(documentIdSchema),
  documentController.remove,
);

export default router;
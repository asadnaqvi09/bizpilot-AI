// /invoice-scans. Dekhne ke liye 'invoice:read'; upload, discard aur convert ke liye 'invoice:write'.
// Convert ke liye 'purchase:write' bhi chahiye (kyunke ye purchase banata aur stock badhata hai).
// Order: login -> ijazat -> upload ki hadd -> file lena -> kaam.

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { invoiceScanRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { invoiceController } from './invoice.controller.js';
import { invoiceSchema } from './invoice.schema.js';
import { uploadInvoice } from './invoice.upload.js';

const router = Router();
router.use(authenticate);
router.post('/', requirePermission('invoice:write'), invoiceScanRateLimiter, uploadInvoice, invoiceController.create);
router.get('/', requirePermission('invoice:read'), validate(invoiceSchema.list), invoiceController.list);
router.get('/:id', requirePermission('invoice:read'), validate(invoiceSchema.id), invoiceController.get);
router.post('/:id/discard', requirePermission('invoice:write'), validate(invoiceSchema.id), invoiceController.discard);
router.post(
  '/:id/convert',
  requirePermission('invoice:write'),
  requirePermission('purchase:write'),
  validate(invoiceSchema.convert),
  invoiceController.convert,
);

export default router;

// Invoice ki file lena (multer, memory mein). PDF, JPG, PNG, WebP; 8 MB tak (Gemini ko base64 mein jati hai, is liye hadd kam).
// Asli check (file ke pehle bytes) service mein hota hai.

import multer from 'multer';
import { AppError } from '../../utils/AppError.js';

export const MAX_INVOICE_MB = 8;
const TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_INVOICE_MB * 1024 * 1024, files: 1, fields: 0 },
  fileFilter: (req, file, callback) =>
    TYPES.has(file.mimetype)
      ? callback(null, true)
      : callback(new AppError(415, 'Only PDF, JPG, PNG or WebP files are supported')),
});

// Form mein file ka field: "file"
export function uploadInvoice(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE';
      return next(
        new AppError(tooBig ? 413 : 400, tooBig ? `File is too large (max ${MAX_INVOICE_MB} MB)` : 'Invalid upload'),
      );
    }
    return next(error);
  });
}

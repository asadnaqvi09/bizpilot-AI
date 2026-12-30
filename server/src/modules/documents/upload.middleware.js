// File upload (multer). File memory mein rehti hai, disk par kabhi nahi likhi jati.
// Multer ke errors ko hamare AppError mein badalta hai, warna client ko 500 milta.

import multer from 'multer';
import { AppError } from '../../utils/AppError.js';

export const MAX_FILE_MB = 10;

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1, fields: 0 },
  fileFilter(req, file, callback) {
    // Pehli chhanni. Asli check (file ke pehle bytes) service mein hota hai.
    const name = file.originalname.toLowerCase();
    const okName = name.endsWith('.pdf') || name.endsWith('.xlsx');
    if (okName && ALLOWED_TYPES.has(file.mimetype)) return callback(null, true);
    return callback(new AppError(415, 'Only PDF and Excel (.xlsx) files are supported'));
  },
});

// Form mein file ka field ka naam: "file"
export function uploadDocument(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE';
      return next(
        new AppError(tooBig ? 413 : 400, tooBig ? `File is too large (max ${MAX_FILE_MB} MB)` : 'Invalid upload'),
      );
    }
    return next(error);
  });
}
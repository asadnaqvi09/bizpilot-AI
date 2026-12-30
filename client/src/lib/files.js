// Document upload ke chhote helpers. Ye check sirf user ki suhulat ke liye hain (galat file par foran message).
// Asli check server karta hai (file ke pehle bytes dekh kar).

export const MAX_DOCUMENT_MB = 10;
export const DOCUMENT_ACCEPT =
  '.pdf,.xlsx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Theek ho to '' , warna user ke liye message
export function validateDocumentFile(file) {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.pdf') && !name.endsWith('.xlsx')) return 'Only PDF and Excel (.xlsx) files are supported.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_DOCUMENT_MB * 1024 * 1024) return `File is too large (max ${MAX_DOCUMENT_MB} MB).`;
  return '';
}

// 1536000 -> '1.5 MB'
export function formatBytes(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return '—';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

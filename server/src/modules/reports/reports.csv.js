// CSV banane ka chhota helper. Excel mein formula chalne se bachane ke liye "=", "+", "-", "@" se shuru hone wala text
// ke aage ' laga dete hain (CSV injection). Numbers ko haath nahi lagate.

const escapeCell = (value) => {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

// headers = ['Name', ...], rows = [[...], ...]. BOM isliye ke Excel UTF-8 (Urdu naam) theek dikhaye.
export function toCsv(headers, rows) {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

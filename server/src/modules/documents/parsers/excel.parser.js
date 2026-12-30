// Excel (.xlsx) se text nikalta hai. Pehli row ko heading maan kar har row ko "Column: value | Column: value"
// ki line banata hai, taake AI ko samajh aaye ke kaun si value kis column ki hai.

import ExcelJS from 'exceljs';
import { AppError } from '../../../utils/AppError.js';

const MAX_SHEETS = 10;
const MAX_ROWS = 5000;
const MAX_COLUMNS = 40;

function cellText(row, column) {
  try {
    return String(row.getCell(column).text ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    return '';
  }
}

export async function parseExcel(buffer) {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new AppError(422, 'Could not read this Excel file. It may be damaged or password protected.');
  }

  const sections = [];
  for (const sheet of workbook.worksheets.slice(0, MAX_SHEETS)) {
    if (sheet.state !== 'visible') continue; // chhupi hui sheets nahi parhte

    const columns = Math.min(sheet.columnCount, MAX_COLUMNS);
    const rows = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      if (rows.length >= MAX_ROWS + 1) return; // +1 heading ke liye
      const cells = Array.from({ length: columns }, (_, index) => cellText(row, index + 1));
      if (cells.some(Boolean)) rows.push(cells);
    });
    if (!rows.length) continue;

    const [headerRow, ...body] = rows;
    const headers = headerRow.map((value, index) => value || `Column ${index + 1}`);
    const lines = body
      .map((cells) =>
        cells
          .map((value, index) => (value ? `${headers[index]}: ${value}` : ''))
          .filter(Boolean)
          .join(' | '),
      )
      .filter(Boolean);
    if (!lines.length) continue;

    sections.push({
      label: `Sheet: ${sheet.name}`,
      // Har chunk ke shuru mein sheet ka naam aur columns, taake chunk akela bhi samajh aaye
      prefix: `Sheet "${sheet.name}" (columns: ${headers.join(', ')})`.slice(0, 300),
      text: lines.join('\n'),
      overlap: false, // rows dohrane ki zaroorat nahi
    });
  }

  return { sections, partCount: sections.length };
}
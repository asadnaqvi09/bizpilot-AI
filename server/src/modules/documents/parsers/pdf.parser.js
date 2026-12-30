// PDF se text nikalta hai, page ba page (taake baad mein "Page 3" bata sakein).
// `pdf-parse/lib/pdf-parse.js` seedha import hota hai: package ka main file import par ek test file parhne ki
// koshish karta hai (known bug).

import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { AppError } from '../../../utils/AppError.js';

const MAX_PAGES = 200;

// Ek page ka text: same line ke tukre jorte hain, nayi line par '\n'
async function renderPage(pageData, pages) {
  const content = await pageData.getTextContent({ normalizeWhitespace: true });
  let lastY;
  let text = '';
  for (const item of content.items) {
    text += lastY === item.transform[5] || lastY === undefined ? item.str : `\n${item.str}`;
    lastY = item.transform[5];
  }
  pages.push(text);
  return text;
}

export async function parsePdf(buffer) {
  const pages = [];
  let info;
  try {
    info = await pdfParse(buffer, { max: MAX_PAGES, pagerender: (page) => renderPage(page, pages) });
  } catch {
    // Kharab, password wali ya adhoori file. Andar ka error client ko nahi dikhate.
    throw new AppError(422, 'Could not read this PDF. It may be damaged or password protected.');
  }
  if (info.numpages > MAX_PAGES) {
    throw new AppError(422, `This PDF has more than ${MAX_PAGES} pages. Please split it.`);
  }

  const sections = pages
    .map((text, index) => ({ label: `Page ${index + 1}`, text: text.trim(), overlap: true }))
    .filter((section) => section.text.length > 0);
  return { sections, partCount: info.numpages };
}
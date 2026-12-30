// Lambay text ko chhote tukron (chunks) mein todta hai, taake AI ko poora document nahi, sirf kaam ke tukre bhejne
// parein. Line ya paragraph ki hadd par todta hai, beech lafz mein nahi.
//
// Section = { label, text, prefix?, overlap? }
//   prefix  = har chunk ke shuru mein dohrane wali line (Excel ke columns)
//   overlap = true ho to agle chunk mein pichle ki aakhri 150 characters dohrate hain (PDF ke liye)

export const MAX_CHUNKS = 500;
const CHUNK_SIZE = 1000;
const OVERLAP = 150;

// Bohot lambi line ko lafzon par tod do
function hardSplit(line, limit) {
  const pieces = [];
  let rest = line;
  while (rest.length > limit) {
    let cut = rest.lastIndexOf(' ', limit);
    if (cut < limit / 2) cut = limit;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

function chunkSection(section) {
  const prefix = section.prefix ? `${section.prefix}\n` : '';
  const budget = Math.max(CHUNK_SIZE - prefix.length, 400);
  const units = section.text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => (line.length > budget ? hardSplit(line, budget) : [line]));

  const chunks = [];
  let current = [];
  let size = 0;
  let fresh = 0; // flush ke baad kitni nayi lines judi (sirf overlap wala hissa dobara chunk na bane)

  const flush = () => {
    if (!fresh) return;
    chunks.push({ label: section.label, text: prefix + current.join('\n') });
    fresh = 0;
    if (!section.overlap) {
      current = [];
      size = 0;
      return;
    }
    const tail = [];
    let tailSize = 0;
    for (let i = current.length - 1; i >= 0; i -= 1) {
      if (tailSize + current[i].length > OVERLAP) break;
      tail.unshift(current[i]);
      tailSize += current[i].length + 1;
    }
    current = tail;
    size = tailSize;
  };

  for (const unit of units) {
    if (size + unit.length + 1 > budget && fresh) flush();
    current.push(unit);
    size += unit.length + 1;
    fresh += 1;
  }
  flush();
  return chunks;
}

export function chunkSections(sections) {
  return sections.flatMap(chunkSection);
}
// Paisa <-> Rupees ke helpers.
// Server har amount integer PAISA mein rakhta aur lauta-ta hai (1 Rs = 100 paisa). Float se hisaab ghalat ho jata hai,
// isliye UI mein sirf dikhate waqt rupees banate hain aur server ko bhejte waqt wapas paisa.

// Server se aaya paisa -> rupees (number). Misal: 125050 -> 1250.5
export function paisaToRupees(paisa) {
  return (Number(paisa) || 0) / 100;
}

// Form mein likha hua rupees (string ya number) -> integer paisa. Misal: '1,250.50' -> 125050
// Ghalat input (khali ya number nahi) par null deta hai, taake form validation use pakar sake.
export function rupeesToPaisa(rupees) {
  const cleaned = String(rupees ?? '')
    .replace(/,/g, '')
    .trim();
  if (cleaned === '') return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  // EPSILON + round: 1.005 jaisi values float ki wajah se 1 paisa kam na hon, aur result hamesha integer rahe.
  return Math.round((value + Number.EPSILON) * 100);
}

const rupeeFormatter = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// Screen par dikhane ke liye. Misal: 125050 -> 'Rs 1,250.5'
export function formatPaisa(paisa) {
  return `Rs ${rupeeFormatter.format(paisaToRupees(paisa))}`;
}

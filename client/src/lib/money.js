// Paisa <-> Rupees (minor unit <-> bari unit) ke helpers, aur business ki currency mein dikhane ka tareeqa.
// Server har amount integer minor unit (paisa/cents) mein rakhta aur lauta-ta hai (1 unit = 100). Float se hisaab ghalat ho jata
// hai, isliye UI mein sirf dikhate waqt bari unit banate hain aur server ko bhejte waqt wapas minor unit.
// Function ke naam (paisa/rupees) purane hi hain, magar ab ye kisi bhi 2-decimal currency (USD, EUR, AED ...) par chalte hain.

// Server se aaya minor unit -> bari unit (number). Misal: 125050 -> 1250.5
export function paisaToRupees(paisa) {
  return (Number(paisa) || 0) / 100;
}

// Form mein likha hua amount (string ya number) -> integer minor unit. Misal: '1,250.50' -> 125050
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

// ---------------------------------------------------------------------------------------------------------------
// Business ki currency aur locale. AppLayout login ke baad (aur settings badalne par) setMoneySettings chalata hai.
// ---------------------------------------------------------------------------------------------------------------

const FALLBACK = { currency: 'PKR', locale: 'en-PK' };
let current = FALLBACK;
let formatter = createFormatter(FALLBACK);

function createFormatter({ currency, locale }) {
  const options = { style: 'currency', minimumFractionDigits: 0, maximumFractionDigits: 2 };
  try {
    return new Intl.NumberFormat(locale, { ...options, currency });
  } catch {
    return new Intl.NumberFormat(FALLBACK.locale, { ...options, currency: FALLBACK.currency }); // ghalat code par crash nahi
  }
}

export function setMoneySettings(settings) {
  if (!settings?.currency || !settings?.locale) return;
  if (settings.currency === current.currency && settings.locale === current.locale) return;
  current = { currency: settings.currency, locale: settings.locale };
  formatter = createFormatter(current);
}

// Number/tareekh ke formatting ke liye bhi wahi locale (lib/format.js istemal karta hai)
export const getLocale = () => current.locale;

// Form ke labels ke liye: 'Rs', '$', 'AED' ...
export function currencySymbol() {
  return formatter.formatToParts(0).find((part) => part.type === 'currency')?.value ?? current.currency;
}

// Screen par dikhane ke liye. Misal: 125050 -> 'Rs 1,250.5' (PKR) ya '$1,250.50' (USD)
export function formatPaisa(paisa) {
  return formatter.format(paisaToRupees(paisa));
}

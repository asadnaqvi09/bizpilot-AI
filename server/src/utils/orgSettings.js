// Business ki settings (timezone, currency, locale) aur unse jude helpers. Pehle sab kuch Karachi/PKR par fixed tha;
// ab har business ki apni settings hain, aur purane businesses (jin mein ye fields nahi) ko DEFAULT_SETTINGS milti hain.
//
// Ek baat yaad rakhein: DB mein amounts "minor unit" (paisa/cents) ke integer hain (1 unit = 100). Is liye sirf wo currencies
// allowed hain jin mein 100 minor units = 1 unit (PKR, USD, EUR, GBP, AED, INR ...). JPY (0 decimals) ya KWD (3) allowed nahi.

import mongoose from 'mongoose';

export const DEFAULT_SETTINGS = Object.freeze({ timezone: 'Asia/Karachi', currency: 'PKR', locale: 'en-PK' });

export function isValidTimeZone(value) {
  if (typeof value !== 'string' || value.length > 64 || (value !== 'UTC' && !value.includes('/'))) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// Jin currencies mein 100 minor units wala hisaab nahi chalta (0 ya 3 decimals). Intl par bharosa nahi kiya, kyunke naye
// CLDR mein PKR bhi "0 decimals" likha hai, jabke hum paisa (1/100) mein hisaab rakhte hain.
const NOT_TWO_DECIMALS = new Set(
  'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF BHD IQD JOD KWD LYD OMR TND'.split(' '),
);

export function isValidCurrency(value) {
  return (
    typeof value === 'string' &&
    /^[A-Z]{3}$/.test(value) &&
    Intl.supportedValuesOf('currency').includes(value) &&
    !NOT_TWO_DECIMALS.has(value)
  );
}

export function isValidLocale(value) {
  try {
    return typeof value === 'string' && value.length <= 35 && Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

export function resolveSettings(organization) {
  return {
    timezone: organization?.timezone || DEFAULT_SETTINGS.timezone,
    currency: organization?.currency || DEFAULT_SETTINGS.currency,
    locale: organization?.locale || DEFAULT_SETTINGS.locale,
  };
}

const CACHE_MS = 60_000;
const cache = new Map();

export async function getOrgSettings(orgId) {
  const key = String(orgId);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  // Model yahan lazily liya jata hai, taake organization.model.js ke saath import ka chakkar na bane
  const organization = await mongoose.model('Organization').findById(orgId).select('timezone currency locale').lean();
  const value = resolveSettings(organization);
  cache.set(key, { value, expires: Date.now() + CACHE_MS });
  return value;
}

// Settings badlne par cache saaf, taake naya timezone/currency foran lage
export function clearSettingsCache(orgId) {
  cache.delete(String(orgId));
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Is timezone mein aaj (ya diye gaye lamhe ki) tareekh: '2026-12-28'
export function dayKey(timeZone, date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);
}

// Timezone UTC se kitna aage/peeche hai (milliseconds), us lamhe par
function offsetMs(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type).value);
  const local = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return local - Math.floor(date.getTime() / 1000) * 1000;
}

// '2026-12-28' ka us timezone mein raat 12 baje wala asli lamha (UTC Date). DST wale din ke liye do dafa hisaab.
export function startOfDay(dateString, timeZone) {
  const [year, month, day] = dateString.split('-').map(Number);
  const guess = Date.UTC(year, month - 1, day);
  const first = guess - offsetMs(new Date(guess), timeZone);
  return new Date(guess - offsetMs(new Date(first), timeZone));
}

// '2026-12-28' + 1 -> '2026-12-29' (timezone se azad, sirf calendar ka hisaab)
export function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

// Do tareekhon ke beech kitne din (b - a)
export function diffDays(a, b) {
  const toUtc = (text) => Date.UTC(...text.split('-').map((part, i) => (i === 1 ? Number(part) - 1 : Number(part))));
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
}

// '2026-02-31' jaisi nakli tareekh pakarne ke liye
export function isRealDate(dateString) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateString) && addDays(dateString, 0) === dateString;
}

// amount = bari unit mein (150.5). Misal: formatMoney(15000, { currency: 'PKR', locale: 'en-PK' })
export function formatMoney(amount, { currency, locale }) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}


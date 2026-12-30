// Register par country chunne se business ki timezone / currency / locale yahan se tay hoti hain.
// Sirf wo currencies hain jin mein 100 minor units = 1 unit (orgSettings.js ki shart). Pehla timezone us mulk ka main timezone hai.
// Nayi country jodni ho to yahan ek line badhayein (aur client/src/lib/countries.js mein bhi).

export const COUNTRIES = {
  PK: { timezones: ['Asia/Karachi'], currency: 'PKR', locale: 'en-PK' },
  IN: { timezones: ['Asia/Kolkata'], currency: 'INR', locale: 'en-IN' },
  BD: { timezones: ['Asia/Dhaka'], currency: 'BDT', locale: 'bn-BD' },
  LK: { timezones: ['Asia/Colombo'], currency: 'LKR', locale: 'en-LK' },
  NP: { timezones: ['Asia/Kathmandu'], currency: 'NPR', locale: 'ne-NP' },
  AE: { timezones: ['Asia/Dubai'], currency: 'AED', locale: 'en-AE' },
  SA: { timezones: ['Asia/Riyadh'], currency: 'SAR', locale: 'ar-SA' },
  QA: { timezones: ['Asia/Qatar'], currency: 'QAR', locale: 'ar-QA' },
  TR: { timezones: ['Europe/Istanbul'], currency: 'TRY', locale: 'tr-TR' },
  EG: { timezones: ['Africa/Cairo'], currency: 'EGP', locale: 'ar-EG' },
  NG: { timezones: ['Africa/Lagos'], currency: 'NGN', locale: 'en-NG' },
  KE: { timezones: ['Africa/Nairobi'], currency: 'KES', locale: 'en-KE' },
  ZA: { timezones: ['Africa/Johannesburg'], currency: 'ZAR', locale: 'en-ZA' },
  GB: { timezones: ['Europe/London'], currency: 'GBP', locale: 'en-GB' },
  DE: { timezones: ['Europe/Berlin'], currency: 'EUR', locale: 'de-DE' },
  FR: { timezones: ['Europe/Paris'], currency: 'EUR', locale: 'fr-FR' },
  ES: { timezones: ['Europe/Madrid'], currency: 'EUR', locale: 'es-ES' },
  IT: { timezones: ['Europe/Rome'], currency: 'EUR', locale: 'it-IT' },
  NL: { timezones: ['Europe/Amsterdam'], currency: 'EUR', locale: 'nl-NL' },
  US: {
    timezones: [
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Phoenix',
      'America/Los_Angeles',
      'America/Anchorage',
      'Pacific/Honolulu',
    ],
    currency: 'USD',
    locale: 'en-US',
  },
  CA: {
    timezones: [
      'America/Toronto',
      'America/Winnipeg',
      'America/Edmonton',
      'America/Vancouver',
      'America/Halifax',
      'America/St_Johns',
    ],
    currency: 'CAD',
    locale: 'en-CA',
  },
  MX: { timezones: ['America/Mexico_City'], currency: 'MXN', locale: 'es-MX' },
  BR: { timezones: ['America/Sao_Paulo'], currency: 'BRL', locale: 'pt-BR' },
  AU: {
    timezones: [
      'Australia/Sydney',
      'Australia/Brisbane',
      'Australia/Adelaide',
      'Australia/Darwin',
      'Australia/Perth',
      'Australia/Hobart',
    ],
    currency: 'AUD',
    locale: 'en-AU',
  },
  NZ: { timezones: ['Pacific/Auckland'], currency: 'NZD', locale: 'en-NZ' },
  SG: { timezones: ['Asia/Singapore'], currency: 'SGD', locale: 'en-SG' },
  MY: { timezones: ['Asia/Kuala_Lumpur'], currency: 'MYR', locale: 'ms-MY' },
  ID: { timezones: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], currency: 'IDR', locale: 'id-ID' },
  PH: { timezones: ['Asia/Manila'], currency: 'PHP', locale: 'en-PH' },
  CN: { timezones: ['Asia/Shanghai'], currency: 'CNY', locale: 'zh-CN' },
};

// country (jaise 'PK') + optional timezone -> { country, timezone, currency, locale }. Ghalat country, ya us mulk ka na hone
// wala timezone ho to null. timezone na diya ho to us mulk ka main timezone.
export function resolveRegion(country, timezone) {
  const entry = Object.hasOwn(COUNTRIES, country) ? COUNTRIES[country] : null;
  if (!entry) return null;
  const zone = timezone || entry.timezones[0];
  if (!entry.timezones.includes(zone)) return null;
  return { country, timezone: zone, currency: entry.currency, locale: entry.locale };
}
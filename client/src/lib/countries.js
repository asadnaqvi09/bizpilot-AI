// Register page ke liye mulk -> timezone/currency. Server (server/src/config/countries.js) isi list ko dobara check karta hai,
// yahan sirf dikhane aur default chunne ke liye hai. Nayi country jodni ho to dono jagah jodein.

export const COUNTRY_DATA = {
  PK: { timezones: ['Asia/Karachi'], currency: 'PKR' },
  IN: { timezones: ['Asia/Kolkata'], currency: 'INR' },
  BD: { timezones: ['Asia/Dhaka'], currency: 'BDT' },
  LK: { timezones: ['Asia/Colombo'], currency: 'LKR' },
  NP: { timezones: ['Asia/Kathmandu'], currency: 'NPR' },
  AE: { timezones: ['Asia/Dubai'], currency: 'AED' },
  SA: { timezones: ['Asia/Riyadh'], currency: 'SAR' },
  QA: { timezones: ['Asia/Qatar'], currency: 'QAR' },
  TR: { timezones: ['Europe/Istanbul'], currency: 'TRY' },
  EG: { timezones: ['Africa/Cairo'], currency: 'EGP' },
  NG: { timezones: ['Africa/Lagos'], currency: 'NGN' },
  KE: { timezones: ['Africa/Nairobi'], currency: 'KES' },
  ZA: { timezones: ['Africa/Johannesburg'], currency: 'ZAR' },
  GB: { timezones: ['Europe/London'], currency: 'GBP' },
  DE: { timezones: ['Europe/Berlin'], currency: 'EUR' },
  FR: { timezones: ['Europe/Paris'], currency: 'EUR' },
  ES: { timezones: ['Europe/Madrid'], currency: 'EUR' },
  IT: { timezones: ['Europe/Rome'], currency: 'EUR' },
  NL: { timezones: ['Europe/Amsterdam'], currency: 'EUR' },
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
  },
  MX: { timezones: ['America/Mexico_City'], currency: 'MXN' },
  BR: { timezones: ['America/Sao_Paulo'], currency: 'BRL' },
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
  },
  NZ: { timezones: ['Pacific/Auckland'], currency: 'NZD' },
  SG: { timezones: ['Asia/Singapore'], currency: 'SGD' },
  MY: { timezones: ['Asia/Kuala_Lumpur'], currency: 'MYR' },
  ID: { timezones: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], currency: 'IDR' },
  PH: { timezones: ['Asia/Manila'], currency: 'PHP' },
  CN: { timezones: ['Asia/Shanghai'], currency: 'CNY' },
};

const names = new Intl.DisplayNames('en', { type: 'region' });

// Dropdown ke liye [code, naam], naam ke hisaab se sorted
export const COUNTRY_OPTIONS = Object.keys(COUNTRY_DATA)
  .map((code) => [code, names.of(code)])
  .sort((a, b) => a[1].localeCompare(b[1]));

const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// Device ke timezone se mulk ka andaza (na mile to khali)
export function guessCountry() {
  const zone = deviceTimeZone();
  return Object.keys(COUNTRY_DATA).find((code) => COUNTRY_DATA[code].timezones.includes(zone)) ?? '';
}

// Is mulk ka timezone: device wala agar us mulk ka ho, warna main (pehla)
export function pickTimeZone(country) {
  const zones = COUNTRY_DATA[country]?.timezones ?? [];
  return zones.includes(deviceTimeZone()) ? deviceTimeZone() : (zones[0] ?? '');
}
// Screen par dikhane ke formatting helpers (date, number, text). Paise ka formatting lib/money.js mein hai.
// Khali ya ghalat value par '—' aata hai, taake table mein "Invalid Date" kabhi na dikhe.

import { getLocale } from './money.js';

const EMPTY = '—';

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Server ki ISO date -> '24 Dec 2026'
export function formatDate(value) {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : EMPTY;
}

// Server ki ISO date -> '24 Dec 2026, 12:41 am' (user ke apne timezone mein)
export function formatDateTime(value) {
  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : EMPTY;
}

// Quantity/stock jaisi aam ginti: 12500 -> '12,500'
export function formatNumber(value) {
  return Number.isFinite(Number(value)) ? new Intl.NumberFormat(getLocale()).format(Number(value)) : EMPTY;
}

// 'manager' -> 'Manager'. Role aur status dikhane ke liye.
export function capitalize(text) {
  if (!text) return EMPTY;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Mongo ki lambi id ka chhota, parhne wala roop (sale/purchase ke number ki jagah): '6592a1f0c3...b7e1' -> '#B7E1A0'
export function shortId(id) {
  return `#${String(id ?? '')
    .slice(-6)
    .toUpperCase()}`;
}

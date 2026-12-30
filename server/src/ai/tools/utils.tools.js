// Tools ke common helper: amount (minor unit -> bari unit), tareekh ki range (business ke apne timezone mein), aur safe error.

import mongoose from 'mongoose';
import { z } from 'zod';
import { addDays, diffDays, isRealDate, startOfDay, dayKey } from '../../utils/orgSettings.js';

// Aisa error jis ka message AI ko wapas dikhana safe hai (baqi errors chhupaye jate hain)
export class ToolError extends Error {}

// DB amount minor unit (paisa/cents) mein hai, AI ko bari unit dikhate hain (15050 -> 150.5).
// Currency ka naam AI ko runTool (index.js) har jawab mein khud dalta hai.
export const rs = (minor) => Math.round(Number(minor ?? 0)) / 100;

// aggregate() mein orgId string kaam nahi karta, ObjectId chahiye
export const toObjectId = (id) => new mongoose.Types.ObjectId(id);

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

// Jin tools ko tareekh chahiye wo ye fields apne schema mein phailate hain
export const dateInput = {
  fromDate: dateString
    .optional()
    .describe("Start date, YYYY-MM-DD (business's local time). Default: 29 days before toDate."),
  toDate: dateString.optional().describe("End date, YYYY-MM-DD, included (business's local time). Default: today."),
};

export const limitInput = (max = 20, fallback = 10) =>
  z.coerce.number().int().min(1).max(max).default(fallback).describe(`How many rows (max ${max})`);

// { fromDate, toDate } -> asli range [start, end). end = toDate ke agle din ki shuruaat. timeZone = business ka timezone.
export function dateRange({ fromDate, toDate }, timeZone) {
  const to = toDate ?? dayKey(timeZone);
  const from = fromDate ?? addDays(to, -29);
  if (!isRealDate(from) || !isRealDate(to)) throw new ToolError('Invalid date');

  const days = diffDays(from, to) + 1;
  if (days < 1) throw new ToolError('fromDate must be on or before toDate');
  if (days > 366) throw new ToolError('Date range cannot be longer than one year');

  return { start: startOfDay(from, timeZone), end: startOfDay(addDays(to, 1), timeZone), from, to, days };
}

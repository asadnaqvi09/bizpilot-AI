// Tools ke common helper: paisa -> Rs, tareekh ki range (Pakistan ka din), aur safe error.

import mongoose from 'mongoose';
import { z } from 'zod';

const DAY_MS = 24 * 60 * 60 * 1000;
const karachiDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }); // '2026-12-28'

// Aisa error jis ka message AI ko wapas dikhana safe hai (baqi errors chhupaye jate hain)
export class ToolError extends Error {}

// DB paisa mein hai, AI ko Rs dikhate hain (15050 -> 150.5)
export const rs = (paisa) => Math.round(Number(paisa ?? 0)) / 100;

// aggregate() mein orgId string kaam nahi karta, ObjectId chahiye
export const toObjectId = (id) => new mongoose.Types.ObjectId(id);

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

// Jin tools ko tareekh chahiye wo ye fields apne schema mein phailate hain
export const dateInput = {
  fromDate: dateString
    .optional()
    .describe('Start date, YYYY-MM-DD (Pakistan time). Default: 29 days before toDate.'),
  toDate: dateString.optional().describe('End date, YYYY-MM-DD, included. Default: today.'),
};

export const limitInput = (max = 20, fallback = 10) =>
  z.coerce.number().int().min(1).max(max).default(fallback).describe(`How many rows (max ${max})`);

// { fromDate, toDate } -> asli range [start, end). end = toDate ke agle din ki shuruaat.
export function dateRange({ fromDate, toDate }) {
  const to = toDate ?? karachiDay.format(new Date());
  const end = new Date(new Date(`${to}T00:00:00+05:00`).getTime() + DAY_MS);
  const from = fromDate ?? karachiDay.format(new Date(end.getTime() - 30 * DAY_MS));
  const start = new Date(`${from}T00:00:00+05:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ToolError('Invalid date');
  }
  if (start >= end) throw new ToolError('fromDate must be on or before toDate');
  if (end - start > 366 * DAY_MS) throw new ToolError('Date range cannot be longer than one year');
  return { start, end, from, to, days: Math.round((end - start) / DAY_MS) };
}
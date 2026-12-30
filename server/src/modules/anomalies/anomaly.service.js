// Anomaly scan + alerts ka logic.
// Scan kab chalta hai: alerts ki list/summary kholne par (har 15 minute mein ek dafa, org ke hisaab se) ya "Check now" dabane par.
// Koi cron/background job nahi: scan jald hota hai aur dobara chalane se duplicate alert nahi banta (dedupeKey + upsert).
// Scan sirf padhta hai, sales/purchases/stock ko kabhi nahi badalta.

import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { getPagination } from '../../utils/pagination.js';
import { addDays, dayKey, getOrgSettings, startOfDay } from '../../utils/orgSettings.js';
import { AuditLog } from '../audit/auditLog.model.js';
import { recordAudit } from '../audit/audit.service.js';
import { Purchase } from '../purchases/purchase.model.js';
import { Sale } from '../sales/sale.model.js';
import { User } from '../users/user.model.js';
import { Anomaly } from './anomaly.model.js';
import { detectPriceJumps, detectSalesDrops, detectVoidSpikes } from './anomaly.detectors.js';

const SCAN_COOLDOWN_MS = 15 * 60 * 1000;
const lastScan = new Map(); // orgId -> aakhri scan ka waqt (is process ke andar; kai servers hon to bhi theek: scan idempotent hai)

const oid = (id) => new mongoose.Types.ObjectId(id);

// Aakhri 3 din (aaj samet) voids ke liye, aakhri 3 mukammal din sales ke liye, aakhri 7 din purchases ke liye
export async function scanOrganization(orgId) {
  const { timezone } = await getOrgSettings(orgId);
  const today = dayKey(timezone);
  const at = (day) => startOfDay(day, timezone);
  const voidDays = [addDays(today, -2), addDays(today, -1), today];
  const salesDays = [addDays(today, -3), addDays(today, -2), addDays(today, -1)];

  const [voids, revenue, purchases] = await Promise.all([
    AuditLog.aggregate([
      { $match: { orgId: oid(orgId), action: 'sale.void', createdAt: { $gte: at(addDays(today, -30)) } } },
      {
        $group: {
          _id: { userId: '$userId', day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } } },
          count: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      {
        $match: {
          orgId: oid(orgId),
          status: 'completed',
          createdAt: { $gte: at(addDays(today, -35)), $lt: at(today) },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } },
          revenue: { $sum: '$total' },
        },
      },
    ]),
    Purchase.aggregate([
      { $match: { orgId: oid(orgId), status: 'received', createdAt: { $gte: at(addDays(today, -120)) } } },
      { $unwind: '$items' },
      { $sort: { createdAt: 1 } },
      { $limit: 20000 },
      {
        $project: {
          _id: 0,
          purchaseId: '$_id',
          productId: { $toString: '$items.productId' },
          name: '$items.name',
          unitCost: '$items.unitCost',
          at: '$createdAt',
          day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } },
        },
      },
    ]),
  ]);

  const voidAlerts = detectVoidSpikes(
    voids.map((row) => ({ userId: String(row._id.userId), day: row._id.day, count: row.count })),
    voidDays,
  );
  const dropAlerts = detectSalesDrops(new Map(revenue.map((row) => [row._id, row.revenue])), salesDays);
  const jumpAlerts = detectPriceJumps(purchases, addDays(today, -7));

  // User ka naam alert mein rakh dete hain (baad mein user badle/hate to bhi alert samajh aaye)
  const userIds = [...new Set(voidAlerts.map((alert) => alert.entity.id))];
  const users = userIds.length
    ? await User.find({ _id: { $in: userIds }, orgId })
        .select('name')
        .lean()
    : [];
  const names = new Map(users.map((user) => [String(user._id), user.name]));
  for (const alert of voidAlerts) alert.metrics.userName = names.get(alert.entity.id) ?? 'A user';

  const alerts = [...voidAlerts, ...jumpAlerts, ...dropAlerts];
  if (alerts.length === 0) return { found: alerts.length, created: 0 };

  // $setOnInsert: pehle se maujood (khaaskar dismiss kiya hua) alert ko dobara chhuta nahi
  const result = await Anomaly.bulkWrite(
    alerts.map((alert) => ({
      updateOne: {
        filter: { orgId: oid(orgId), dedupeKey: alert.dedupeKey },
        update: { $setOnInsert: { ...alert, orgId: oid(orgId), status: 'open' } },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  return { found: alerts.length, created: result.upsertedCount };
}

// Cooldown ke saath scan: ghalti hone par list ko kharab nahi karta (log hota hai)
async function scanIfDue(orgId) {
  const key = String(orgId);
  if (Date.now() - (lastScan.get(key) ?? 0) < SCAN_COOLDOWN_MS) return;
  lastScan.set(key, Date.now());
  try {
    await scanOrganization(orgId);
  } catch (error) {
    lastScan.delete(key);
    logger.error({ err: error, orgId: key }, 'Anomaly scan failed');
  }
}

// "Check now": cooldown ko nahi dekhta
export async function scanNow(orgId) {
  lastScan.set(String(orgId), Date.now());
  return scanOrganization(orgId);
}

export async function listAnomalies(orgId, query) {
  await scanIfDue(orgId);
  const { page, limit, skip } = getPagination(query);
  const filter = { orgId: oid(orgId), ...(query.status === 'all' ? {} : { status: query.status ?? 'open' }) };
  const [data, total] = await Promise.all([
    Anomaly.find(filter).sort({ day: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Anomaly.countDocuments(filter),
  ]);
  return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

// Dashboard card ke liye: khule alerts ki ginti aur un mein se critical
export async function getAnomalySummary(orgId) {
  await scanIfDue(orgId);
  const rows = await Anomaly.aggregate([
    { $match: { orgId: oid(orgId), status: 'open' } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
  ]);
  const count = (severity) => rows.find((row) => row._id === severity)?.count ?? 0;
  return { open: count('warning') + count('critical'), critical: count('critical') };
}

// AI tool ke liye: khule alerts (naye pehle, critical pehle)
export async function getOpenAnomalies(orgId, limit) {
  await scanIfDue(orgId);
  const rows = await Anomaly.find({ orgId: oid(orgId), status: 'open' })
    .sort({ day: -1, createdAt: -1 })
    .limit(50)
    .lean();
  rows.sort((a, b) => Number(b.severity === 'critical') - Number(a.severity === 'critical'));
  return rows.slice(0, limit);
}

export async function updateAnomalyStatus(orgId, id, status, userId) {
  const anomaly = await Anomaly.findOneAndUpdate(
    { _id: id, orgId },
    { $set: { status, statusBy: status === 'open' ? null : userId, statusAt: status === 'open' ? null : new Date() } },
    { new: true },
  ).lean();
  if (!anomaly) throw new AppError(404, 'Alert not found');
  await recordAudit({
    orgId,
    userId,
    action: 'anomaly.update',
    entity: 'Anomaly',
    entityId: anomaly._id,
    metadata: { rule: anomaly.rule, status },
  });
  return anomaly;
}

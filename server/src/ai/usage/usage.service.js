// AI ki roz ki limit lagana aur tokens ka hisaab rakhna.
//
// Chat ka tareeqa (2.1.4 mein):
//   const slot = await reserveRequest({ orgId, userId });     // limit check + 1 request ginna
//   try {
//     const response = await chat(...);                       // (tools ki loop mein kai baar bhi ho sakta hai)
//     await recordUsage({ orgId, userId, feature: 'chat', response, day: slot.day });
//   } catch (error) {
//     await releaseRequest({ orgId, userId, day: slot.day }); // AI poori tarah fail: request wapas
//     throw error;
//   }

import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { dayKey, getOrgSettings } from '../../utils/orgSettings.js';
import { AI_FEATURES, AiUsage } from './aiUsage.model.js';

// Business ke apne timezone ka aaj ka din, jaise '2026-12-26'. Limit un ki raat 12 baje reset hoti hai.
async function todayFor(orgId) {
  const { timezone } = await getOrgSettings(orgId);
  return dayKey(timezone);
}

// Row mein requests < limit ho to +1, warna upsert nayi row banane ki koshish karta hai aur unique index
// (11000) rok deta hai. Yahi "limit poori" ka matlab hai. Do requests ek saath aayen tab bhi theek rehta hai.
async function reserveOne(orgId, userId, day, limit) {
  try {
    await AiUsage.findOneAndUpdate(
      { orgId, userId, day, requests: { $lt: limit } },
      { $inc: { requests: 1 } },
      { upsert: true },
    );
    return true;
  } catch (error) {
    if (error?.code === 11000) return false;
    throw error;
  }
}

function releaseOne(orgId, userId, day) {
  return AiUsage.updateOne({ orgId, userId, day, requests: { $gt: 0 } }, { $inc: { requests: -1 } });
}

export async function reserveRequest({ orgId, userId }) {
  const day = await todayFor(orgId);

  if (!(await reserveOne(orgId, userId, day, env.AI_DAILY_LIMIT_PER_USER))) {
    throw new AppError(429, 'You have reached your daily AI limit. It resets at midnight (business time).');
  }
  // Org ki limit poori ho to user ka abhi liya hua request wapas kar dete hain
  if (!(await reserveOne(orgId, null, day, env.AI_DAILY_LIMIT_PER_ORG))) {
    await releaseOne(orgId, userId, day);
    throw new AppError(429, 'Your business has reached its daily AI limit. Please try tomorrow.');
  }
  return { day };
}

export async function releaseRequest({ orgId, userId, day }) {
  await Promise.all([releaseOne(orgId, userId, day), releaseOne(orgId, null, day)]);
}

// llm.chat() ke jawab se tokens aur provider ka hisaab likhta hai (user ki row mein bhi, org ki mein bhi).
// Hisaab likhne mein masla aaye to user ka jawab nahi rokte, sirf log likhte hain.
export async function recordUsage({ orgId, userId, feature, response, day }) {
  if (!AI_FEATURES.includes(feature)) throw new Error(`Unknown AI feature: ${feature}`);
  const usageDay = day ?? (await todayFor(orgId));
  const provider = String(response.provider ?? '');
  if (!/^[a-z0-9_-]+$/.test(provider)) return; // key mein dot/dollar nahi jane dete

  const increments = {
    inputTokens: response.usage?.inputTokens ?? 0,
    outputTokens: response.usage?.outputTokens ?? 0,
    [`byProvider.${provider}`]: 1,
    [`byFeature.${feature}`]: 1,
  };
  try {
    await Promise.all([
      AiUsage.updateOne({ orgId, userId, day: usageDay }, { $inc: increments }),
      AiUsage.updateOne({ orgId, userId: null, day: usageDay }, { $inc: increments }),
    ]);
  } catch (error) {
    logger.warn({ err: error }, 'Could not record AI usage');
  }
}

// Aaj ka hisaab: "aap ke 50 mein se 12 use hue" dikhane ke liye (baad mein GET /ai/usage banega)
export async function getUsageSummary({ orgId, userId }) {
  const day = await todayFor(orgId);
  const [mine, org] = await Promise.all([
    AiUsage.findOne({ orgId, userId, day }).lean(),
    AiUsage.findOne({ orgId, userId: null, day }).lean(),
  ]);
  const view = (row, limit) => ({
    used: row?.requests ?? 0,
    limit,
    inputTokens: row?.inputTokens ?? 0,
    outputTokens: row?.outputTokens ?? 0,
  });
  return {
    day,
    user: view(mine, env.AI_DAILY_LIMIT_PER_USER),
    org: view(org, env.AI_DAILY_LIMIT_PER_ORG),
  };
}
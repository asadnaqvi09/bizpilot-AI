// AI chat ka asli kaam: limit lagana, history uthana, AI se poochna, tools chalana (loop), jawab save karna.

import { chat } from '../../ai/llm/llm.js';
import { buildSystemPrompt } from '../../ai/prompts/system.prompt.js';
import { getToolDefinitions, runTool } from '../../ai/tools/index.js';
import {
  getUsageSummary,
  recordUsage,
  releaseRequest,
  reserveRequest,
} from '../../ai/usage/usage.service.js';
import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';
import { resolveSettings } from '../../utils/orgSettings.js';
import { Organization } from '../organizations/organization.model.js';
import { User } from '../users/user.model.js';
import { Conversation } from './conversation.model.js';
import { Message } from './message.model.js';

const HISTORY_MESSAGES = 10; // pichle kitne messages AI ko dikhane hain
const HISTORY_CHARS = 2000; // har purane message ki hadd
const MAX_TOOL_ROUNDS = 4; // AI zyada se zyada itni baar tools maang sakta hai
const MAX_CALLS_PER_ROUND = 4;
const MAX_TOOL_RESULT_CHARS = 12_000;

async function findOwnConversation(auth, id) {
  const conversation = await Conversation.findOne({ _id: id, orgId: auth.orgId, userId: auth.userId });
  if (!conversation) throw new AppError(404, 'Conversation not found');
  return conversation;
}

async function loadHistory(auth, conversationId) {
  const rows = await Message.find({ conversationId, orgId: auth.orgId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(HISTORY_MESSAGES)
    .select('role content')
    .lean();
  return rows.reverse().map((row) => ({ role: row.role, content: row.content.slice(0, HISTORY_CHARS) }));
}

// Tool ka jawab bohot bara ho to AI ko chhota karne ko kehte hain (context na bhar jaye)
function limitResult(result) {
  return JSON.stringify(result).length > MAX_TOOL_RESULT_CHARS
    ? { error: 'Result too large. Ask for a narrower date range or fewer rows.' }
    : result;
}

// AI -> (tools maange -> hum chalayen -> jawab wapas) ... -> final text
async function runAssistant({ auth, settings, system, history, message, day }) {
  const tools = getToolDefinitions(auth.role);
  const messages = [...history, { role: 'user', content: message }];
  const toolsUsed = new Set();
  const totals = { inputTokens: 0, outputTokens: 0 };
  let last;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
    // Aakhri chakkar mein tools nahi dete, taake AI ko jawab dena hi pade
    last = await chat({
      system,
      messages,
      tools: round < MAX_TOOL_ROUNDS ? tools : undefined,
      feature: 'chat',
    });
    await recordUsage({ orgId: auth.orgId, userId: auth.userId, feature: 'chat', response: last, day });
    totals.inputTokens += last.usage.inputTokens;
    totals.outputTokens += last.usage.outputTokens;

    if (!last.toolCalls.length) break;

    // Har tool call ka jawab dena zaroori hai, is liye pehle hadd laga kar hi AI ke message mein daalte hain
    const calls = last.toolCalls.slice(0, MAX_CALLS_PER_ROUND);
    messages.push({ role: 'assistant', content: last.text || undefined, toolCalls: calls });

    const results = await Promise.all(
      calls.map((call) =>
        runTool({ name: call.name, args: call.args, orgId: auth.orgId, role: auth.role, settings }),
      ),
    );
    calls.forEach((call, index) => {
      toolsUsed.add(call.name);
      messages.push({
        role: 'tool',
        toolCallId: call.id,
        name: call.name,
        content: limitResult(results[index]),
      });
    });
  }

  const reply = last.text?.trim() || 'I could not produce an answer. Please try rephrasing your question.';
  return { reply, toolsUsed: [...toolsUsed], totals, provider: last.provider, model: last.model };
}

export async function chatWithAssistant({ auth, message, conversationId }) {
  // 1) Conversation (agar di hai) isi user ki honi chahiye
  const existing = conversationId ? await findOwnConversation(auth, conversationId) : null;
  const [org, user] = await Promise.all([
    Organization.findById(auth.orgId).select('name timezone currency locale').lean(),
    User.findById(auth.userId).select('name').lean(),
  ]);

  // 2) Limit check (poori hone par yahin 429 ban kar rukta hai)
  const slot = await reserveRequest({ orgId: auth.orgId, userId: auth.userId });

  try {
    const history = existing ? await loadHistory(auth, existing._id) : [];
    const settings = resolveSettings(org);
    const system = buildSystemPrompt({ orgName: org?.name, userName: user?.name, role: auth.role, settings });
    const result = await runAssistant({ auth, settings, system, history, message, day: slot.day });

    // 3) Kamyabi ke baad hi save: fail hone par adhoori chat nahi bachti
    const now = new Date();
    const conversation =
      existing ??
      (await Conversation.create({
        orgId: auth.orgId,
        userId: auth.userId,
        title: message.slice(0, 80),
        lastMessageAt: now,
      }));
    if (existing) await Conversation.updateOne({ _id: existing._id }, { lastMessageAt: now });

    const base = { orgId: auth.orgId, userId: auth.userId, conversationId: conversation._id };
    const [, saved] = await Message.insertMany([
      { ...base, role: 'user', content: message, createdAt: now },
      {
        ...base,
        role: 'assistant',
        content: result.reply,
        toolsUsed: result.toolsUsed,
        provider: result.provider,
        model: result.model,
        inputTokens: result.totals.inputTokens,
        outputTokens: result.totals.outputTokens,
        createdAt: new Date(now.getTime() + 1),
      },
    ]);

    return {
      conversationId: String(conversation._id),
      reply: { id: String(saved._id), content: result.reply, createdAt: saved.createdAt },
      toolsUsed: result.toolsUsed,
    };
  } catch (error) {
    // Jawab nahi mila: user ki limit wapas
    await releaseRequest({ orgId: auth.orgId, userId: auth.userId, day: slot.day });
    throw error;
  }
}

export async function listConversations(auth, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { orgId: auth.orgId, userId: auth.userId };
  const [rows, total] = await Promise.all([
    Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('title lastMessageAt')
      .lean(),
    Conversation.countDocuments(filter),
  ]);
  return {
    data: rows.map((row) => ({ id: String(row._id), title: row.title, lastMessageAt: row.lastMessageAt })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getConversationMessages(auth, id) {
  const conversation = await findOwnConversation(auth, id);
  const rows = await Message.find({ conversationId: conversation._id, orgId: auth.orgId })
    .sort({ createdAt: 1, _id: 1 })
    .limit(200)
    .select('role content toolsUsed createdAt')
    .lean();
  return {
    data: rows.map((row) => ({
      id: String(row._id),
      role: row.role,
      content: row.content,
      toolsUsed: row.toolsUsed ?? [],
      createdAt: row.createdAt,
    })),
  };
}

export async function deleteConversation(auth, id) {
  const conversation = await findOwnConversation(auth, id);
  await Message.deleteMany({ conversationId: conversation._id, orgId: auth.orgId });
  await conversation.deleteOne();
  return { deleted: true };
}

export function getUsage(auth) {
  return getUsageSummary({ orgId: auth.orgId, userId: auth.userId });
}
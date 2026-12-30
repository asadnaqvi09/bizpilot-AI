// Saare tools ek jagah. ai.service sirf do cheezein use karta hai:
//   getToolDefinitions(role) -> AI ko dikhane wali list (sirf wo tools jin ki is role ko ijazat ho)
//   runTool({ name, args, orgId, role, settings }) -> tool chalata hai, hamesha object wapas (error bhi object)
//   settings = { timezone, currency, locale } business ki apni settings (ai.service deta hai)

import { z } from 'zod';
import { hasPermission } from '../../config/permissions.js';
import { logger } from '../../utils/logger.js';
import { anomalyTools } from './anomalies.tools.js';
import { forecastTools } from './forecast.tools.js';
import { customerTools } from './customers.tools.js';
import { documentTools } from './documents.tools.js';
import { inventoryTools } from './inventory.tools.js';
import { purchaseTools } from './purchases.tools.js';
import { reportTools } from './reports.tools.js';
import { salesTools } from './sales.tools.js';
import { ToolError } from './utils.tools.js';

const allTools = [
  ...inventoryTools,
  ...salesTools,
  ...purchaseTools,
  ...customerTools,
  ...documentTools,
  ...reportTools,
  ...anomalyTools,
  ...forecastTools,
];

const byName = new Map();
for (const tool of allTools) {
  if (byName.has(tool.name)) throw new Error(`Duplicate AI tool name: ${tool.name}`);
  // Zod schema se hi AI ko dikhane wali JSON schema banti hai (ek jagah, do kaam)
  const schema = z.toJSONSchema(tool.input, { io: 'input' });
  delete schema.$schema;
  byName.set(tool.name, { ...tool, parameters: schema });
}

export function getToolDefinitions(role) {
  return [...byName.values()]
    .filter((tool) => hasPermission(role, tool.permission))
    .map(({ name, description, parameters }) => ({ name, description, parameters }));
}

export async function runTool({ name, args, orgId, role, settings }) {
  const tool = byName.get(name);
  if (!tool) return { error: `Unknown tool: ${name}` };
  // AI ne ghalat tool maanga ho tab bhi permission yahan dobara check hoti hai
  if (!hasPermission(role, tool.permission)) {
    return { error: 'You are not allowed to see this information' };
  }

  const parsed = tool.input.safeParse(args ?? {});
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`)
      .join('; ');
    return { error: `Invalid arguments: ${problems}` }; // AI dekh kar dobara theek se maang sakta hai
  }

  try {
    const result = await tool.handler({ orgId, role, settings }, parsed.data);
    // Amounts bari unit mein hain; AI ko batate hain ke kaun si currency (har jawab mein)
    return result && typeof result === 'object' && !Array.isArray(result)
      ? { currency: settings.currency, ...result }
      : result;
  } catch (error) {
    if (error instanceof ToolError) return { error: error.message };
    logger.error({ err: error, tool: name }, 'AI tool failed'); // arguments log nahi karte
    return { error: 'Could not fetch this information right now' };
  }
}
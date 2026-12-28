// Saare tools ek jagah. ai.service sirf do cheezein use karta hai:
//   getToolDefinitions(role) -> AI ko dikhane wali list (sirf wo tools jin ki is role ko ijazat ho)
//   runTool({ name, args, orgId, role }) -> tool chalata hai, hamesha object wapas (error bhi object)

import { z } from 'zod';
import { hasPermission } from '../../config/permissions.js';
import { logger } from '../../utils/logger.js';
import { customerTools } from './customers.tools.js';
import { documentTools } from './documents.tools.js';
import { inventoryTools } from './inventory.tools.js';
import { purchaseTools } from './purchases.tools.js';
import { salesTools } from './sales.tools.js';
import { ToolError } from './toolUtils.js';

const allTools = [
  ...inventoryTools,
  ...salesTools,
  ...purchaseTools,
  ...customerTools,
  ...documentTools,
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

export async function runTool({ name, args, orgId, role }) {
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
    return await tool.handler({ orgId, role }, parsed.data);
  } catch (error) {
    if (error instanceof ToolError) return { error: error.message };
    logger.error({ err: error, tool: name }, 'AI tool failed'); // arguments log nahi karte
    return { error: 'Could not fetch this information right now' };
  }
}
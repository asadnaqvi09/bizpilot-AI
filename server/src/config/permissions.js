export const permissions = Object.freeze({
  owner: ['*'],
  admin: [
    'user:read', 'user:write',
    'category:read', 'category:write',
    'product:read', 'product:write',
    'supplier:read', 'supplier:write',
    'customer:read', 'customer:write',
    'inventory:read', 'inventory:write',
    'sale:read', 'sale:write',
    'purchase:read', 'purchase:write',
    'dashboard:read', 'audit:read',
  ],
  manager: [
    'user:read',
    'category:read', 'category:write',
    'product:read', 'product:write',
    'supplier:read', 'supplier:write',
    'customer:read', 'customer:write',
    'inventory:read', 'inventory:write',
    'sale:read', 'sale:write',
    'purchase:read', 'purchase:write',
    'dashboard:read',
  ],
  staff: [
    'category:read', 'product:read',
    'supplier:read', 'customer:read',
    'inventory:read', 'sale:read', 'sale:write',
    'purchase:read',
    'dashboard:read',
  ],
});

export function hasPermission(role, permission) {
  const granted = permissions[role] ?? [];
  return granted.includes('*') || granted.includes(permission);
}

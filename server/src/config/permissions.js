// Role -> permissions ka naqsha (RBAC). Naya feature: yahan permission add karo, phir route par requirePermission lagao.
// 'owner' ke paas '*' hai (sab kuch). Permission ka naam 'module:action' hota hai.

export const permissions = Object.freeze({
  owner: ['*'],
  admin: [
    'user:read',
    'user:write',
    'category:read',
    'category:write',
    'product:read',
    'product:write',
    'supplier:read',
    'supplier:write',
    'customer:read',
    'customer:write',
    'inventory:read',
    'inventory:write',
    'sale:read',
    'sale:write',
    'sale:void',
    'purchase:read',
    'purchase:write',
    'purchase:cancel',
    'dashboard:read',
    'audit:read',
    'organization:read',
  ],
  manager: [
    'user:read',
    'category:read',
    'category:write',
    'product:read',
    'product:write',
    'supplier:read',
    'supplier:write',
    'customer:read',
    'customer:write',
    'inventory:read',
    'inventory:write',
    'sale:read',
    'sale:write',
    'sale:void',
    'purchase:read',
    'purchase:write',
    'purchase:cancel',
    'dashboard:read',
    'organization:read',
  ],
  staff: [
    'category:read',
    'product:read',
    'supplier:read',
    'customer:read',
    'inventory:read',
    'sale:read',
    'sale:write',
    'purchase:read',
    'dashboard:read',
    'organization:read',
  ],
});

export function hasPermission(role, permission) {
  const granted = permissions[role] ?? [];
  return granted.includes('*') || granted.includes(permission);
}

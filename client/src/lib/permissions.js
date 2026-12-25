// Frontend par permission check (sirf UI dikhane/chhupane ke liye).
// Asli suraksha server karta hai (har route par requirePermission). Ye check sirf buttons/menus ke liye hai.
// Permission ka naam server jaisa hota hai: 'module:action', misal 'sale:void'. Owner ke paas ['*'] hota hai (sab kuch).

// Kya user ke paas ye ek permission hai?
export function can(permissions, required) {
  if (!Array.isArray(permissions)) return false;
  return permissions.includes('*') || permissions.includes(required);
}

// Kya user ke paas in mein se koi ek bhi permission hai? (menu item ke liye kaam aata hai)
export function canAny(permissions, requiredList) {
  return requiredList.some((required) => can(permissions, required));
}

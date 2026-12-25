// Component ke andar permission check: const { can } = usePermission(); can('sale:void')
// Sirf UI (button/menu dikhane ya chhupane) ke liye. Asli suraksha server par hoti hai.

import { useAppSelector } from '../app/hooks.js';
import { selectPermissions } from '../features/auth/authSlice.js';
import { can as hasPermission, canAny as hasAnyPermission } from '../lib/permissions.js';

export function usePermission() {
  const permissions = useAppSelector(selectPermissions);

  return {
    permissions,
    // Kya user ke paas ye ek permission hai? Owner ke '*' par hamesha true.
    can: (required) => hasPermission(permissions, required),
    // In mein se koi ek bhi? Menu item ke liye.
    canAny: (requiredList) => hasAnyPermission(permissions, requiredList),
  };
}

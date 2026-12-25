// Sirf us ko dikhao jis ke paas permission ho. Misal:
//   <PermissionGate permission="sale:void"><Button>Void</Button></PermissionGate>
//   <PermissionGate anyOf={['user:read', 'audit:read']}>...</PermissionGate>
// fallback (optional): permission na ho to is ki jagah ye dikhao. Ye sirf UI hai; asli rok-tok server karta hai.

import { usePermission } from '../../hooks/usePermission.js';

export default function PermissionGate({ permission, anyOf, fallback = null, children }) {
  const { can, canAny } = usePermission();
  const allowed = permission ? can(permission) : anyOf ? canAny(anyOf) : false;
  return allowed ? children : fallback;
}

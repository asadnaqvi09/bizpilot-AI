// Audit log ki rows ko insani zubaan mein badalne ke helpers (sirf dikhane ke liye; server sirf action/entity/metadata deta hai).
//   auditLabel(action)       : 'sale.create' -> 'Sale created', 'auth.login_failed' -> 'Login failed'
//   auditDetails(metadata)   : { total: 45000, itemCount: 2 } -> 'Total Rs 450 · 2 items'
//   auditLink(entity, id)    : Sale/Purchase ki row ko unke detail page ka link (baqi ka link nahi)

import { formatPaisa } from './money.js';

const VERBS = {
  create: 'created',
  update: 'updated',
  delete: 'deleted',
  remove: 'deleted',
  deactivate: 'deactivated',
  void: 'voided',
  receive: 'received',
  cancel: 'cancelled',
  adjust: 'adjusted',
  login: 'logged in',
  logout: 'logged out',
  register: 'registered',
};

// Khaas naam jo "Entity verb" ke formule se theek nahi bante
const SPECIAL = {
  'auth.login': 'Signed in',
  'auth.logout': 'Signed out',
  'auth.register': 'Organization registered',
  'auth.login_failed': 'Failed sign-in attempt',
  'auth.refresh_reuse_detected': 'Session token reuse detected',
  'purchase.receive': 'Purchase received',
  'inventory.adjust': 'Stock adjusted',
  'organization.update': 'Organization updated',
};

export function auditLabel(action) {
  if (!action) return '—';
  if (SPECIAL[action]) return SPECIAL[action];
  const [entity, verb] = action.split('.');
  const text = `${entity} ${VERBS[verb] ?? verb ?? ''}`.trim().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function auditDetails(metadata) {
  if (!metadata || typeof metadata !== 'object') return '—';
  const parts = [];
  if (typeof metadata.total === 'number') parts.push(`Total ${formatPaisa(metadata.total)}`);
  if (typeof metadata.itemCount === 'number')
    parts.push(`${metadata.itemCount} ${metadata.itemCount === 1 ? 'item' : 'items'}`);
  if (typeof metadata.quantityChange === 'number') {
    parts.push(`${metadata.quantityChange > 0 ? '+' : ''}${metadata.quantityChange} units`);
  }
  if (metadata.reason) parts.push(String(metadata.reason));
  if (metadata.role) parts.push(`Role: ${metadata.role}`);
  if (metadata.isActive !== undefined) parts.push(metadata.isActive ? 'Reactivated' : 'Deactivated');
  if (Array.isArray(metadata.fields)) parts.push(`Changed: ${metadata.fields.join(', ')}`);
  return parts.length ? parts.join(' · ') : '—';
}

export function auditLink(entity, entityId) {
  if (!entityId) return null;
  if (entity === 'Sale') return `/sales/${entityId}`;
  if (entity === 'Purchase') return `/purchases/${entityId}`;
  return null;
}

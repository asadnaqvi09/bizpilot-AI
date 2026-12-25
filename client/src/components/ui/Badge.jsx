// Chhota rangeen label: status (Completed/Void), role (Manager), Active/Inactive, Low stock.
// tone: gray, green, red, yellow, blue.

import { cn } from '../../lib/cn.js';

const TONES = {
  gray: 'bg-slate-100 text-slate-700',
  green: 'bg-green-100 text-green-800',
  red: 'bg-red-100 text-red-800',
  yellow: 'bg-yellow-100 text-yellow-800',
  blue: 'bg-brand-100 text-brand-700',
};

export default function Badge({ tone = 'gray', className, children }) {
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone], className)}
    >
      {children}
    </span>
  );
}

// Dashboard ka ek chhota card: icon + label + bara number (+ neeche chhota hint). `to` do to poora card link ban jata hai.
// tone: 'default' (neela icon) ya 'warning' (peela, jaise low stock).

import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';

const TONES = {
  default: 'bg-brand-50 text-brand-600',
  warning: 'bg-yellow-100 text-yellow-700',
};

export default function StatCard({ icon: Icon, label, value, hint, to, tone = 'default' }) {
  const body = (
    <div className="flex items-start gap-4">
      <div className={cn('rounded-lg p-2.5', TONES[tone])}>
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 truncate text-2xl font-semibold text-slate-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );

  const classes = 'block rounded-xl border border-slate-200 bg-white p-5';
  return to ? (
    <Link to={to} className={cn(classes, 'transition-colors hover:border-brand-500')}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}

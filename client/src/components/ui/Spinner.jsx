// Ghoomta hua loading icon. Default rang brand neela; button ke andar `inherit` do to button ka text-color use hota hai.

import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function Spinner({ size = 20, inherit = false, label = 'Loading', className }) {
  return (
    <Loader2
      role="status"
      aria-label={label}
      size={size}
      className={cn('animate-spin', !inherit && 'text-brand-600', className)}
    />
  );
}

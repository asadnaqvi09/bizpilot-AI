// Label + dropdown + error. Options children mein dete hain:
//   <Select label="Category" error={...} {...register('categoryId')}><option value="">None</option>...</Select>

import { useId } from 'react';
import { cn } from '../../lib/cn.js';

export default function Select({ label, error, id, className, children, ref, ...props }) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
          {label}
          {props.required && <span className="text-red-500"> *</span>}
        </label>
      )}
      <select
        id={selectId}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? messageId : undefined}
        className={cn(
          'block h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900',
          'focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500',
          error ? 'border-red-400' : 'border-slate-300',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={messageId} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

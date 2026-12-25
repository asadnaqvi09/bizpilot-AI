// Label + input + error message ek saath. react-hook-form ke saath: <Input label="Name" error={errors.name?.message} {...register('name')} />
// multiline=true par <textarea> ban jata hai (notes, description). React 19 mein `ref` seedha prop hota hai.

import { useId } from 'react';
import { cn } from '../../lib/cn.js';

export default function Input({ label, error, hint, id, multiline = false, className, ref, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const Field = multiline ? 'textarea' : 'input';

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
          {props.required && <span className="text-red-500"> *</span>}
        </label>
      )}
      <Field
        id={inputId}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        className={cn(
          'block w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400',
          'focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500',
          multiline ? 'min-h-24 py-2' : 'h-10',
          error ? 'border-red-400' : 'border-slate-300',
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={messageId} className="text-sm text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="text-sm text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

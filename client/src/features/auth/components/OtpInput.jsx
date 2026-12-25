// 4 alag dibbon wala OTP input. Sirf ginti qabool karta hai.
// Kaam: type karte hi agle dibbe par jaana, Backspace par pichhle par, poora code paste karna, aur 4 digit poore hote hi onComplete.
// value ek string hai ('' se '4821' tak); parent usay control karta hai.

import { useEffect, useRef } from 'react';
import { cn } from '../../../lib/cn.js';

export const OTP_LENGTH = 4;

export default function OtpInput({ value, onChange, onComplete, disabled = false, invalid = false, focusKey = 0 }) {
  const refs = useRef([]);

  // Pehle dibbe par focus: page khulte hi aur jab parent focusKey badle (ghalat code ke baad)
  useEffect(() => {
    refs.current[0]?.focus();
  }, [focusKey]);

  const update = (next) => {
    onChange(next);
    if (next.length === OTP_LENGTH) onComplete?.(next);
  };

  const handleChange = (index, event) => {
    const digits = event.target.value.replace(/\D/g, '');
    if (!digits) return;
    // Ek dibbe mein ek se zyada digit (autofill / paste) aaye to wahin se bhar do
    const next = (value.slice(0, index) + digits).slice(0, OTP_LENGTH);
    update(next);
    refs.current[Math.min(next.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (value.length > index) {
        onChange(value.slice(0, index)); // is dibbe aur aage ka saaf
        refs.current[index]?.focus();
      } else if (index > 0) {
        onChange(value.slice(0, index - 1));
        refs.current[index - 1]?.focus();
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!digits) return;
    update(digits);
    refs.current[Math.min(digits.length, OTP_LENGTH - 1)]?.focus();
  };

  return (
    <div className="flex justify-center gap-3" role="group" aria-label="Verification code">
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={value[index] ?? ''}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.target.select()}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={invalid || undefined}
          className={cn(
            'h-14 w-12 rounded-xl border bg-white text-center text-2xl font-semibold text-slate-900 transition-colors sm:h-16 sm:w-14',
            'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none disabled:opacity-60',
            invalid ? 'border-red-400' : value[index] ? 'border-brand-500' : 'border-slate-300',
          )}
        />
      ))}
    </div>
  );
}

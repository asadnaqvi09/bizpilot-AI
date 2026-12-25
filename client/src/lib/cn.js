// CSS classes jodne ka chhota helper: false/undefined/null wali classes khud hat jati hain.
// Misal: cn('px-2', isActive && 'bg-blue-600', className)

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

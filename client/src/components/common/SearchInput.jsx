// Search box (icon + clear button). Controlled hai: value aur onChange(text) parent deta hai.
// Server ko har akshar par request na jaye, is liye parent isay useDebounce se guzarta hai:
//   const [search, setSearch] = useState(''); const debouncedSearch = useDebounce(search);

import { Search, X } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function SearchInput({ value, onChange, placeholder = 'Search...', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="block h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-9 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

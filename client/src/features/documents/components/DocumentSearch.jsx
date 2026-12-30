// Documents mein seedhi search: sawal likho, sab se milte-julte tukre (document ka naam, page/sheet, text) dekho.
// Ye wahi search hai jo AI chat mein istemal karta hai, yahan sirf dekhne aur parakhne ke liye.
// Har search AI ki roz ki limit mein 1 request ginti hai.

import { useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { useSearchDocumentsMutation } from '../../../api/documentApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';

export default function DocumentSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null); // null = abhi search nahi hui
  const [searchDocuments, { isLoading }] = useSearchDocumentsMutation();

  const trimmed = query.trim();

  const submit = async (event) => {
    event.preventDefault();
    if (trimmed.length < 2) return;
    try {
      setResults(await searchDocuments(trimmed).unwrap());
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <section className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-base font-semibold text-slate-900">Search inside documents</h2>
      <p className="mt-1 text-sm text-slate-500">
        Find the passages the AI assistant would use. Uses 1 AI request per search.
      </p>

      <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={300}
          placeholder="e.g. What is the return policy?"
          aria-label="Search inside documents"
          className="block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none"
        />
        <Button type="submit" icon={Search} loading={isLoading} disabled={trimmed.length < 2}>
          Search
        </Button>
      </form>

      {results && results.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">No matching passage found in your documents.</p>
      )}

      {results && results.length > 0 && (
        <ul className="mt-4 space-y-3">
          {results.map((item, index) => (
            <li key={`${item.documentId}-${index}`} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-900">{item.filename}</span>
                <Badge>{item.label}</Badge>
                <Badge tone="blue">Match {Math.round(item.score * 100)}%</Badge>
              </div>
              {/* Plain text: document ka text kabhi HTML ki tarah nahi chalta */}
              <p className="mt-2 line-clamp-5 text-sm break-words whitespace-pre-wrap text-slate-600">{item.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Cart ki lines: product, price, quantity (likh kar badal sakte ho), line total aur hata-ne ka button.
// Quantity text ke tor par rakhi hai taake user mita kar naya number likh sake; ghalat ho to us line par error dikhta hai.
// Line ki quantity stock se zyada nahi ho sakti (server bhi 409 deta, yahan pehle hi bata dete hain).

import { Trash2 } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';

// Text se quantity: sirf 1..100000 ka whole number, warna null
export function parseQuantity(text) {
  return /^[1-9]\d{0,5}$/.test(String(text).trim()) ? Number(text) : null;
}

// Ek line ka error (ya null). line = { product, quantity (text) }
export function lineError(line) {
  const quantity = parseQuantity(line.quantity);
  if (quantity === null) return 'Enter a whole number, 1 or more';
  if (quantity > line.product.stock) return `Only ${formatNumber(line.product.stock)} in stock`;
  return null;
}

export default function CartLines({ lines, onQuantityChange, onRemove }) {
  if (lines.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">Cart is empty. Search a product and click it to add.</p>
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {lines.map((line) => {
        const error = lineError(line);
        const quantity = parseQuantity(line.quantity);
        return (
          <li key={line.product._id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-slate-900">{line.product.name}</div>
              <div className="text-xs text-slate-500">
                {formatPaisa(line.product.unitPrice)} each · {formatNumber(line.product.stock)} in stock
              </div>
              {error && (
                <Badge tone="red" className="mt-1">
                  {error}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                inputMode="numeric"
                aria-label={`Quantity of ${line.product.name}`}
                value={line.quantity}
                onChange={(event) => onQuantityChange(line.product._id, event.target.value)}
                className="h-9 w-20 rounded-lg border border-slate-300 px-2 text-right text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <div className="w-28 text-right text-sm font-medium text-slate-900">
                {quantity === null ? '—' : formatPaisa(line.product.unitPrice * quantity)}
              </div>
              <button
                type="button"
                onClick={() => onRemove(line.product._id)}
                aria-label={`Remove ${line.product.name}`}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// Purchase cart ki lines: product, quantity, cost (har piece ki qeemat, rupees mein) aur line total.
// Sale se farq: yahan price supplier se aata hai, isliye har line mein cost khud likhte hain (product ka pichla cost pehle se bhar diya jata hai).
// Quantity aur cost text ke tor par rakhe hain taake user mita kar naya likh sake; ghalat ho to line par error dikhta hai.
// Stock ki koi hadd nahi (maal aa raha hai).

import { Trash2 } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import { formatPaisa, rupeesToPaisa } from '../../../lib/money.js';
import { parseQuantity } from '../../sales/components/CartLines.jsx';

// Ek line ka error (ya null). line = { product, quantity (text), unitCost (text, rupees) }
export function purchaseLineError(line) {
  if (parseQuantity(line.quantity) === null) return 'Enter a whole number quantity, 1 or more';
  if (rupeesToPaisa(line.unitCost) === null) return 'Enter the cost per piece (0 or more)';
  return null;
}

const INPUT =
  'h-9 rounded-lg border border-slate-300 px-2 text-right text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

export default function PurchaseCartLines({ lines, onChange, onRemove }) {
  if (lines.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        Nothing added yet. Search a product and click it to add.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-slate-100">
      {lines.map((line) => {
        const error = purchaseLineError(line);
        const quantity = parseQuantity(line.quantity);
        const cost = rupeesToPaisa(line.unitCost);
        return (
          <li key={line.product._id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-slate-900">{line.product.name}</div>
                <div className="text-xs text-slate-500">{line.product.sku}</div>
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
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-500">
                Qty
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`Quantity of ${line.product.name}`}
                  value={line.quantity}
                  onChange={(event) => onChange(line.product._id, { quantity: event.target.value })}
                  className={`${INPUT} w-20`}
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-500">
                Cost (Rs)
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Cost of ${line.product.name}`}
                  value={line.unitCost}
                  onChange={(event) => onChange(line.product._id, { unitCost: event.target.value })}
                  className={`${INPUT} w-28`}
                />
              </label>
              <div className="ml-auto text-sm font-medium text-slate-900">
                {quantity === null || cost === null ? '—' : formatPaisa(cost * quantity)}
              </div>
            </div>
            {error && (
              <Badge tone="red" className="mt-2">
                {error}
              </Badge>
            )}
          </li>
        );
      })}
    </ul>
  );
}

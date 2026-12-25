// Sale mein product dhoondhne aur cart mein daalne ka box. Search karo (name ya SKU), result par click = cart mein.
// Sirf ACTIVE products aate hain (server inactive product ki sale reject karta hai). Stock 0 wale dikhte hain par click nahi hote.
// Price yahan sirf dikhane ke liye hai; asli price server DB se leta hai.
// purchase=true (Purchases ka page isi ko use karta hai): stock 0 wala bhi add ho sakta hai (maal aa hi to raha hai),
// aur price ki jagah product ka pichla cost (costPrice) dikhta hai.

import { useState } from 'react';
import { useGetProductsQuery } from '../../../api/productApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { useDebounce } from '../../../hooks/useDebounce.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';

export default function ProductPicker({ onPick, cartQuantities, purchase = false }) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search).trim();
  const { data, error, isFetching } = useGetProductsQuery({ page: 1, limit: 20, search: debounced, isActive: 'true' });
  const products = data?.items ?? [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">Add products</h2>
      <SearchInput value={search} onChange={setSearch} placeholder="Search product by name or SKU" />
      <div className="mt-3 max-h-96 overflow-y-auto">
        {error && !data ? (
          <p className="py-6 text-center text-sm text-red-600">{getErrorMessage(error)}</p>
        ) : isFetching && !data ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : products.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            {debounced ? 'No matching products.' : 'No active products yet.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {products.map((product) => {
              const inCart = cartQuantities.get(product._id) ?? 0;
              const soldOut = !purchase && product.stock <= 0;
              const maxed = !purchase && inCart >= product.stock;
              return (
                <li key={product._id}>
                  <button
                    type="button"
                    disabled={soldOut || maxed}
                    onClick={() => onPick(product)}
                    className="flex w-full items-center justify-between gap-3 px-2 py-2.5 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>
                      <span className="block text-sm font-medium text-slate-900">{product.name}</span>
                      <span className="block text-xs text-slate-500">
                        {product.sku} ·{' '}
                        {product.stock <= 0 ? 'Out of stock' : `${formatNumber(product.stock)} in stock`}
                        {inCart > 0 && ` · ${formatNumber(inCart)} in cart`}
                      </span>
                    </span>
                    <span className="text-sm font-medium text-slate-700">
                      {purchase
                        ? product.costPrice
                          ? `Cost ${formatPaisa(product.costPrice)}`
                          : 'No cost yet'
                        : formatPaisa(product.unitPrice)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

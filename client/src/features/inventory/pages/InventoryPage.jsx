// Inventory ka page, do tab:
//   "Stock levels" : products ki list stock ke saath (search, low stock filter), har row par "Adjust" aur "History".
//   "History"      : stock movements (naya pehle): kab, kis product ka, kitna badla, pehle/baad, wajah, kis ne.
//                    "History" button se ek product tak limit ho jata hai (URL mein ?productId=...), "Show all" se hat jata hai.
// Tab URL mein rehta hai (?tab=history), taake refresh par wahin raho.
// Stock sirf server badalta hai: Adjust dialog -> POST /inventory/adjustments; sales/purchases apne aap movement banate hain.

import { useEffect, useState } from 'react';
import { History, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../../../api/helpers.js';
import { useGetStockMovementsQuery } from '../../../api/inventoryApi.js';
import { useGetProductsQuery } from '../../../api/productApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { cn } from '../../../lib/cn.js';
import { formatDateTime, formatNumber } from '../../../lib/format.js';
import { StockBadge } from '../../products/pages/ProductsPage.jsx';
import StockAdjustDialog from '../components/StockAdjustDialog.jsx';

function Tabs({ tab, onChange }) {
  const items = [
    { id: 'stock', label: 'Stock levels' },
    { id: 'history', label: 'History' },
  ];
  return (
    <div role="tablist" className="mb-4 flex gap-1 border-b border-slate-200">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={tab === item.id}
          onClick={() => onChange(item.id)}
          className={cn(
            '-mb-px border-b-2 px-4 py-2 text-sm font-medium',
            tab === item.id
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Tab 1: stock levels
function StockLevels({ onShowHistory }) {
  const { can } = usePermission();
  const { setPage, search, setSearch, filters, setFilters, params } = useListParams({
    initialFilters: { lowStock: '' },
  });
  const { data, error, isLoading, isFetching, refetch } = useGetProductsQuery({ ...params, isActive: 'true' });
  const [adjusting, setAdjusting] = useState(null);

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">{row.name}</div>
          <div className="text-xs text-slate-500">{row.sku}</div>
        </div>
      ),
    },
    { key: 'stock', header: 'In stock', align: 'right', render: (row) => <StockBadge product={row} /> },
    { key: 'threshold', header: 'Alert level', align: 'right', render: (row) => formatNumber(row.lowStockThreshold) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" icon={History} onClick={() => onShowHistory(row)}>
            History
          </Button>
          {can('inventory:write') && (
            <Button size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => setAdjusting(row)}>
              Adjust
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (error && !data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          title="Could not load stock"
          description={getErrorMessage(error)}
          action={<Button onClick={refetch}>Try again</Button>}
        />
      </div>
    );
  }

  const isFiltering = Boolean(params.search || params.lowStock);
  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or SKU" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={filters.lowStock === 'true'}
            onChange={(event) => setFilters({ lowStock: event.target.checked ? 'true' : '' })}
            className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Low stock only
        </label>
      </div>
      <Table
        columns={columns}
        rows={data?.items}
        loading={isLoading}
        fetching={isFetching}
        emptyTitle={isFiltering ? 'No matching products' : 'No active products yet'}
        emptyDescription={
          isFiltering ? 'Try changing the search or filter.' : 'Add products first, then manage their stock here.'
        }
      />
      <Pagination pagination={data?.pagination} onPageChange={setPage} />
      <StockAdjustDialog open={Boolean(adjusting)} product={adjusting} onClose={() => setAdjusting(null)} />
    </>
  );
}

// ---------------------------------------------------------------- Tab 2: history
function MovementChange({ value }) {
  return (
    <Badge tone={value > 0 ? 'green' : 'red'}>
      {value > 0 ? '+' : ''}
      {formatNumber(value)}
    </Badge>
  );
}

function MovementHistory({ productId, productLabel, onClearProduct }) {
  const { page, setPage, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetStockMovementsQuery({ ...params, productId });

  // Aakhri page khali ho jaye to peeche aa jao
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  // Server product aur user ka naam populate karke bhejta hai; na mile (purana/deleted) to dash
  const columns = [
    { key: 'createdAt', header: 'When', render: (row) => formatDateTime(row.createdAt) },
    {
      key: 'product',
      header: 'Product',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">{row.productId?.name ?? '—'}</div>
          <div className="text-xs text-slate-500">{row.productId?.sku ?? ''}</div>
        </div>
      ),
    },
    { key: 'change', header: 'Change', align: 'right', render: (row) => <MovementChange value={row.quantityChange} /> },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (row) => `${formatNumber(row.quantityBefore)} → ${formatNumber(row.quantityAfter)}`,
    },
    { key: 'reason', header: 'Reason', render: (row) => <span className="line-clamp-2 max-w-xs">{row.reason}</span> },
    { key: 'by', header: 'By', render: (row) => row.createdBy?.name ?? '—' },
  ];

  if (error && !data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white">
        <EmptyState
          title="Could not load history"
          description={getErrorMessage(error)}
          action={<Button onClick={refetch}>Try again</Button>}
        />
      </div>
    );
  }

  return (
    <>
      {productId && (
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700">
          Showing history for <span className="font-semibold">{productLabel || 'this product'}</span>
          <button
            type="button"
            onClick={onClearProduct}
            aria-label="Show all products"
            className="rounded-full p-0.5 hover:bg-brand-100"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
      <Table
        columns={columns}
        rows={data?.items}
        loading={isLoading}
        fetching={isFetching}
        emptyTitle="No stock movements yet"
        emptyDescription="Purchases, sales and adjustments will appear here."
      />
      <Pagination pagination={data?.pagination} onPageChange={setPage} />
    </>
  );
}

// ---------------------------------------------------------------- Page
export default function InventoryPage() {
  const [urlParams, setUrlParams] = useSearchParams();
  const tab = urlParams.get('tab') === 'history' ? 'history' : 'stock';
  const productId = urlParams.get('productId') ?? '';
  const [productLabel, setProductLabel] = useState('');

  const goTo = (nextTab, nextProductId = '') => {
    const next = new URLSearchParams();
    if (nextTab === 'history') next.set('tab', 'history');
    if (nextProductId) next.set('productId', nextProductId);
    setUrlParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader title="Inventory" description="Check stock levels, fix counts and see every stock movement." />
      <Tabs tab={tab} onChange={(id) => goTo(id)} />
      {tab === 'stock' ? (
        <StockLevels
          onShowHistory={(product) => {
            setProductLabel(product.name);
            goTo('history', product._id);
          }}
        />
      ) : (
        <MovementHistory productId={productId} productLabel={productLabel} onClearProduct={() => goTo('history')} />
      )}
    </>
  );
}

// Forecast: pichli sales dekh kar andaza ke kaunsa maal kitne din chalega aur kitna mangwana chahiye.
// Roz ki ausat bikri pichle 14 aur 28 din se nikalti hai. Ye ANDAZA hai, yaqeen nahi: "Low" confidence wale products (naye ya kam bikne wale)
// par bharosa kam rakho. Teen settings: supplier kitne din mein maal deta hai, bachao ke extra din, aur maal aane ke baad kitne din ka stock chahiye.
// Sirf 'forecast:read' wale (owner, admin, manager) dekh sakte hain.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, Clock, PackageX, Wallet } from 'lucide-react';
import { useGetForecastQuery } from '../../../api/forecastApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import StatCard from '../../../components/common/StatCard.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Input from '../../../components/ui/Input.jsx';
import Table from '../../../components/ui/Table.jsx';
import { cn } from '../../../lib/cn.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { formatDay } from '../../anomalies/describe.js';

const DEFAULTS = { leadTimeDays: '7', safetyDays: '3', coverDays: '30' };
const LIMITS = { leadTimeDays: [0, 90], safetyDays: [0, 30], coverDays: [1, 180] };

const STATUS = {
  out_of_stock: { tone: 'red', label: 'Out of stock' },
  reorder_now: { tone: 'red', label: 'Reorder now' },
  reorder_soon: { tone: 'yellow', label: 'Reorder soon' },
  ok: { tone: 'green', label: 'OK' },
  overstock: { tone: 'blue', label: 'Overstocked' },
};
const CONFIDENCE = { low: 'gray', medium: 'blue', high: 'green' };

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'reorder_now', label: 'Reorder now' },
  { value: 'reorder_soon', label: 'Reorder soon' },
  { value: 'ok', label: 'OK' },
  { value: 'overstock', label: 'Overstocked' },
];

// Text box ki value ko hadd ke andar ka integer banata hai; ghalat likha ho to null (purani value rehti hai)
function toInt(text, [min, max]) {
  const number = Number(text);
  if (text.trim() === '' || !Number.isInteger(number) || number < min || number > max) return null;
  return number;
}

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
  { key: 'stock', header: 'In stock', align: 'right', render: (row) => formatNumber(row.stock) },
  { key: 'dailyRate', header: 'Sells / day', align: 'right', render: (row) => formatNumber(row.dailyRate) },
  {
    key: 'forecastUnits',
    header: 'Next 30 days',
    align: 'right',
    render: (row) => (
      <div>
        <div>{formatNumber(row.forecastUnits)}</div>
        {row.trendPercent !== null && (
          <div className={cn('text-xs', row.trendPercent >= 0 ? 'text-green-700' : 'text-red-700')}>
            {row.trendPercent >= 0 ? '+' : ''}
            {row.trendPercent}% vs before
          </div>
        )}
      </div>
    ),
  },
  {
    key: 'daysOfStock',
    header: 'Stock lasts',
    align: 'right',
    render: (row) =>
      row.daysOfStock === null ? (
        '—'
      ) : (
        <div>
          <div>{row.stock <= 0 ? '0 days' : `${formatNumber(row.daysOfStock)} days`}</div>
          {row.stockoutDay && <div className="text-xs text-slate-500">until {formatDay(row.stockoutDay)}</div>}
        </div>
      ),
  },
  {
    key: 'suggestedQty',
    header: 'Suggested order',
    align: 'right',
    render: (row) =>
      row.suggestedQty > 0 ? (
        <div>
          <div className="font-medium text-slate-900">{formatNumber(row.suggestedQty)}</div>
          {row.estimatedCost > 0 && <div className="text-xs text-slate-500">≈ {formatPaisa(row.estimatedCost)}</div>}
        </div>
      ) : (
        '—'
      ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <Badge tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Badge>,
  },
  {
    key: 'confidence',
    header: 'Confidence',
    render: (row) => <Badge tone={CONFIDENCE[row.confidence]}>{row.confidence}</Badge>,
  },
];

export default function ForecastPage() {
  const [form, setForm] = useState(DEFAULTS); // text boxes (jo likha ja raha hai)
  const [applied, setApplied] = useState({ leadTimeDays: 7, safetyDays: 3, coverDays: 30 }); // jo server ko gaya
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Har akshar par server ko request na jaye: 400ms ruk kar search chalta hai
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, error, isLoading, isFetching, refetch } = useGetForecastQuery({
    ...applied,
    status,
    search: debouncedSearch,
  });

  const invalid = Object.keys(LIMITS).some((key) => toInt(form[key], LIMITS[key]) === null);

  function apply(event) {
    event.preventDefault();
    if (invalid) return;
    setApplied({
      leadTimeDays: toInt(form.leadTimeDays, LIMITS.leadTimeDays),
      safetyDays: toInt(form.safetyDays, LIMITS.safetyDays),
      coverDays: toInt(form.coverDays, LIMITS.coverDays),
    });
  }

  const field = (key) => ({
    value: form[key],
    inputMode: 'numeric',
    error: toInt(form[key], LIMITS[key]) === null ? `${LIMITS[key][0]} to ${LIMITS[key][1]}` : undefined,
    onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    <>
      <PageHeader
        title="Forecast"
        description="An estimate of how fast each product sells and when to reorder. Based on the last 4 weeks of sales."
      />

      <form
        onSubmit={apply}
        className="mb-6 grid items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
      >
        <Input label="Supplier delivery (days)" {...field('leadTimeDays')} />
        <Input label="Safety buffer (days)" {...field('safetyDays')} />
        <Input label="Stock to cover after delivery (days)" {...field('coverDays')} />
        <div className="sm:pt-6">
          <Button type="submit" disabled={invalid} loading={isFetching && !isLoading}>
            Update
          </Button>
        </div>
      </form>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load the forecast"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {data && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                icon={PackageX}
                tone={data.summary.outOfStock > 0 ? 'warning' : 'default'}
                label="Out of stock (and selling)"
                value={formatNumber(data.summary.outOfStock)}
              />
              <StatCard
                icon={Clock}
                tone={data.summary.reorderNow > 0 ? 'warning' : 'default'}
                label="Reorder now"
                value={formatNumber(data.summary.reorderNow)}
                hint="Will run out before a new order arrives."
              />
              <StatCard
                icon={Boxes}
                label="Reorder soon"
                value={formatNumber(data.summary.reorderSoon)}
                hint={`${formatNumber(data.summary.products)} products with recent sales`}
              />
              <StatCard
                icon={Wallet}
                label="Suggested order cost"
                value={formatPaisa(data.summary.suggestedOrderCost)}
                hint="At current cost prices."
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={status === item.value}
                  onClick={() => setStatus(item.value)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
                    status === item.value
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="ml-auto w-full sm:w-64">
              <SearchInput value={search} onChange={setSearch} placeholder="Search product or SKU" />
            </div>
          </div>

          <Table
            columns={columns}
            rows={data?.rows}
            rowKey={(row) => row.productId}
            loading={isLoading}
            fetching={isFetching}
            emptyTitle="Nothing to forecast yet"
            emptyDescription="Products appear here once they have completed sales in the last 4 weeks."
          />
          {data && data.total > data.rows.length && (
            <p className="text-sm text-slate-500">
              Showing the first {data.rows.length} of {data.total}. Use the filters to narrow down.
            </p>
          )}
          <p className="text-xs text-slate-500">
            Products with no sales in the last 4 weeks are not listed. Check{' '}
            <Link to="/products" className="text-brand-600">
              Products
            </Link>{' '}
            for those.
          </p>
        </div>
      )}
    </>
  );
}

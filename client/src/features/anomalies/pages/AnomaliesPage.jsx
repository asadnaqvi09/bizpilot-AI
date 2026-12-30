// Alerts: "kuch ghalat lag raha hai" ki list. Server teen cheezein dekhta hai: ek user ki bohat zyada void sales, kisi product ki
// cost mein achanak bara farq, aur kisi din ki sales aam se bohat kam. Ye sirf shak batate hain, saboot nahi: dekho, jaanch karo,
// phir Acknowledge (dekh liya) ya Dismiss (masla nahi) karo. Dismiss kiya hua alert wapas nahi aata.
// Alerts dekhne ke liye 'anomaly:read', Check now / status badalne ke liye 'anomaly:write' (owner, admin, manager).

import { useEffect } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useGetAnomaliesQuery, useScanAnomaliesMutation } from '../../../api/anomalyApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { cn } from '../../../lib/cn.js';
import AlertCard from '../components/AlertCard.jsx';

const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'all', label: 'All' },
];

export default function AnomaliesPage() {
  const { page, setPage, filters, setFilters, params } = useListParams({
    limit: 10,
    initialFilters: { status: 'open' },
  });
  const { data, error, isLoading, isFetching, refetch } = useGetAnomaliesQuery(params);
  const [scan, { isLoading: scanning }] = useScanAnomaliesMutation();

  // Aakhri item hata/badal kar page khali ho jaye to pichle page par
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  async function checkNow() {
    try {
      const result = await scan().unwrap();
      toast.success(
        result.created > 0
          ? `${result.created} new ${result.created === 1 ? 'alert' : 'alerts'} found.`
          : 'Checked. Nothing new found.',
      );
    } catch (scanError) {
      toast.error(getErrorMessage(scanError));
    }
  }

  const actions = (
    <PermissionGate permission="anomaly:write">
      <Button variant="secondary" icon={RefreshCw} loading={scanning} onClick={checkNow}>
        Check now
      </Button>
    </PermissionGate>
  );

  return (
    <>
      <PageHeader
        title="Alerts"
        description="Unusual activity worth a look. These are warnings to review, not proof of a problem."
        actions={actions}
      />

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter alerts">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filters.status === item.value}
            onClick={() => setFilters({ status: item.value })}
            className={cn(
              'rounded-full border px-3 py-1 text-sm font-medium transition-colors',
              filters.status === item.value
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner size={32} />
        </div>
      )}

      {error && !data && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load alerts"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      )}

      {data && (
        <div className={cn('space-y-3', isFetching && 'opacity-60')}>
          {data.items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white">
              <EmptyState
                icon={ShieldCheck}
                title={filters.status === 'open' ? 'No open alerts' : 'No alerts here'}
                description="Everything looks normal. New alerts appear here when something unusual is found."
              />
            </div>
          ) : (
            data.items.map((alert) => <AlertCard key={alert._id} alert={alert} />)
          )}
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </div>
      )}
    </>
  );
}

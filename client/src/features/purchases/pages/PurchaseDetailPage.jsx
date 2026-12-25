// Ek purchase ki tafseel: items (quantity, cost), total, supplier, kis ne banayi, notes.
// "Cancel purchase" sirf purchase:cancel walon ko aur sirf received purchase par. Cancel FINAL hai: jo stock aaya tha wapas ghatta hai.
// Agar us maal mein se kuch bik chuka ho to stock kam par jata hai aur server 409 "Insufficient stock" deta hai (toast mein dikhta hai).
// Cancel ke baad RTK Query purchase, list, products, inventory aur dashboard khud dobara mangwata hai.

import { useState } from 'react';
import { ArrowLeft, Ban } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '../../../api/helpers.js';
import { useCancelPurchaseMutation, useGetPurchaseQuery } from '../../../api/purchaseApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import Table from '../../../components/ui/Table.jsx';
import { formatDateTime, formatNumber, shortId } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { PurchaseStatusBadge } from './PurchasesPage.jsx';

const itemColumns = [
  { key: 'name', header: 'Product', render: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
  { key: 'quantity', header: 'Qty', align: 'right', render: (row) => formatNumber(row.quantity) },
  { key: 'unitCost', header: 'Cost', align: 'right', render: (row) => formatPaisa(row.unitCost) },
  { key: 'lineTotal', header: 'Total', align: 'right', render: (row) => formatPaisa(row.lineTotal) },
];

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

export default function PurchaseDetailPage() {
  const { id } = useParams();
  const { data: purchase, error, isLoading, refetch } = useGetPurchaseQuery(id);
  const [cancelPurchase, { isLoading: isCancelling }] = useCancelPurchaseMutation();
  const [confirming, setConfirming] = useState(false);

  const confirmCancel = async () => {
    try {
      await cancelPurchase(id).unwrap();
      toast.success('Purchase cancelled. Stock has been reduced.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  };

  const back = (
    <Link to="/purchases" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700">
      <ArrowLeft size={16} aria-hidden="true" /> Back to purchases
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner label="Loading purchase" />
      </div>
    );
  }
  if (error || !purchase) {
    return (
      <>
        {back}
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title={error?.status === 404 ? 'Purchase not found' : 'Could not load purchase'}
            description={getErrorMessage(error)}
            action={error?.status === 404 ? undefined : <Button onClick={refetch}>Try again</Button>}
          />
        </div>
      </>
    );
  }

  return (
    <>
      {back}
      <PageHeader
        title={`Purchase ${shortId(purchase._id)}`}
        description={formatDateTime(purchase.createdAt)}
        actions={
          <>
            <PurchaseStatusBadge status={purchase.status} />
            {purchase.status === 'received' && (
              <PermissionGate permission="purchase:cancel">
                <Button variant="danger" icon={Ban} onClick={() => setConfirming(true)}>
                  Cancel purchase
                </Button>
              </PermissionGate>
            )}
          </>
        }
      />

      <dl className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Info label="Supplier">{purchase.supplierId?.name ?? '—'}</Info>
        <Info label="Recorded by">{purchase.createdBy?.name ?? '—'}</Info>
        <Info label="Notes">{purchase.notes || '—'}</Info>
      </dl>

      <Table columns={itemColumns} rows={purchase.items} rowKey={(row) => row.productId} />
      <div className="mt-4 flex justify-end">
        <div className="rounded-xl bg-slate-50 px-5 py-3 text-right">
          <div className="text-xs text-slate-500 uppercase">Total</div>
          <div className="text-2xl font-semibold text-slate-900">{formatPaisa(purchase.total)}</div>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={confirmCancel}
        loading={isCancelling}
        title="Cancel this purchase"
        message="The stock that came with this purchase will be removed from inventory. If some of it is already sold, this will fail. A cancelled purchase cannot be restored."
        confirmLabel="Cancel purchase"
      />
    </>
  );
}

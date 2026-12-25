// Ek sale ki tafseel: items, total, customer, kis ne banayi, notes. "Void sale" sirf sale:void walon ko aur sirf completed sale par.
// Void FINAL hai: stock wapas aa jata hai aur sale dobara completed nahi ho sakti (server 409 deta hai).
// Void ke baad RTK Query is sale, sales ki list, products, inventory aur dashboard khud dobara mangwata hai.

import { useState } from 'react';
import { ArrowLeft, Ban } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '../../../api/helpers.js';
import { useGetSaleQuery, useVoidSaleMutation } from '../../../api/saleApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import Table from '../../../components/ui/Table.jsx';
import { formatDateTime, formatNumber, shortId } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { SaleStatusBadge } from './SalesPage.jsx';

const itemColumns = [
  { key: 'name', header: 'Product', render: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
  { key: 'quantity', header: 'Qty', align: 'right', render: (row) => formatNumber(row.quantity) },
  { key: 'unitPrice', header: 'Price', align: 'right', render: (row) => formatPaisa(row.unitPrice) },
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

export default function SaleDetailPage() {
  const { id } = useParams();
  const { data: sale, error, isLoading, refetch } = useGetSaleQuery(id);
  const [voidSale, { isLoading: isVoiding }] = useVoidSaleMutation();
  const [confirming, setConfirming] = useState(false);

  const confirmVoid = async () => {
    try {
      await voidSale(id).unwrap();
      toast.success('Sale voided. Stock has been returned.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirming(false);
    }
  };

  const back = (
    <Link to="/sales" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-700">
      <ArrowLeft size={16} aria-hidden="true" /> Back to sales
    </Link>
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner label="Loading sale" />
      </div>
    );
  }
  if (error || !sale) {
    return (
      <>
        {back}
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title={error?.status === 404 ? 'Sale not found' : 'Could not load sale'}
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
        title={`Sale ${shortId(sale._id)}`}
        description={formatDateTime(sale.createdAt)}
        actions={
          <>
            <SaleStatusBadge status={sale.status} />
            {sale.status === 'completed' && (
              <PermissionGate permission="sale:void">
                <Button variant="danger" icon={Ban} onClick={() => setConfirming(true)}>
                  Void sale
                </Button>
              </PermissionGate>
            )}
          </>
        }
      />

      <dl className="mb-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Info label="Customer">{sale.customerId?.name ?? 'Walk-in'}</Info>
        <Info label="Sold by">{sale.createdBy?.name ?? '—'}</Info>
        <Info label="Notes">{sale.notes || '—'}</Info>
      </dl>

      <Table columns={itemColumns} rows={sale.items} rowKey={(row) => row.productId} />
      <div className="mt-4 flex justify-end">
        <div className="rounded-xl bg-slate-50 px-5 py-3 text-right">
          <div className="text-xs text-slate-500 uppercase">Total</div>
          <div className="text-2xl font-semibold text-slate-900">{formatPaisa(sale.total)}</div>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={confirmVoid}
        loading={isVoiding}
        title="Void this sale"
        message="Stock for every item will go back to inventory. A voided sale cannot be restored; you would have to create a new sale."
        confirmLabel="Void sale"
      />
    </>
  );
}

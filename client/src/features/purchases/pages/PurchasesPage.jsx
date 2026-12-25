// Purchases ki list (naya pehle) + purchase number se search (jaise A1B2C3 ya #A1B2C3, ya uska koi hissa).
// Row par click = detail page. "New purchase" sirf purchase:write walon ko dikhta hai.
// Supplier ka naam server list mein bhejta hai (populate); supplier na ho to "—".
// Purchase delete nahi hoti, sirf cancel hoti hai (detail page par).

import { useEffect } from 'react';
import { PackagePlus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../api/helpers.js';
import { useGetPurchasesQuery } from '../../../api/purchaseApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatDateTime, shortId } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';

export function PurchaseStatusBadge({ status }) {
  return (
    <Badge tone={status === 'cancelled' ? 'red' : 'green'}>{status === 'cancelled' ? 'Cancelled' : 'Received'}</Badge>
  );
}

export default function PurchasesPage() {
  const navigate = useNavigate();
  const { can } = usePermission();
  const { page, setPage, search, setSearch, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetPurchasesQuery(params);

  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  const columns = [
    {
      key: 'id',
      header: 'Purchase',
      render: (row) => <span className="font-medium text-slate-900">{shortId(row._id)}</span>,
    },
    { key: 'createdAt', header: 'Date', render: (row) => formatDateTime(row.createdAt) },
    { key: 'supplier', header: 'Supplier', render: (row) => row.supplierId?.name ?? '—' },
    { key: 'items', header: 'Items', align: 'right', render: (row) => row.items.length },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="font-medium">{formatPaisa(row.total)}</span>,
    },
    { key: 'status', header: 'Status', render: (row) => <PurchaseStatusBadge status={row.status} /> },
    { key: 'by', header: 'By', render: (row) => row.createdBy?.name ?? '—' },
  ];

  return (
    <>
      <PageHeader
        title="Purchases"
        description="Stock you bought from suppliers. Open one to see items or cancel it."
        actions={
          <PermissionGate permission="purchase:write">
            <Button icon={Plus} onClick={() => navigate('/purchases/new')}>
              New purchase
            </Button>
          </PermissionGate>
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by purchase number, e.g. A1B2C3" />
      </div>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load purchases"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.items}
            loading={isLoading}
            fetching={isFetching}
            onRowClick={(row) => navigate(`/purchases/${row._id}`)}
            emptyTitle={params.search ? 'No matching purchases' : 'No purchases yet'}
            emptyDescription={
              params.search ? 'Check the purchase number and try again.' : 'Record your first purchase to add stock.'
            }
            emptyAction={
              !params.search && can('purchase:write') ? (
                <Button icon={PackagePlus} onClick={() => navigate('/purchases/new')}>
                  New purchase
                </Button>
              ) : undefined
            }
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}
    </>
  );
}

// Sales ki list (naya pehle). Row par click = detail page. "New sale" sirf sale:write walon ko dikhta hai.
// Customer ka naam: server list mein customerId ke sath naam bhi bhejta hai (populate); customer na ho to "Walk-in".
// Search: sale number (jaise A1B2C3 ya #A1B2C3, ya uska koi hissa) likho; server id ke hissay se dhoondhta hai.
// Sale delete nahi hoti, sirf void hoti hai (detail page par).

import { useEffect } from 'react';
import { Plus, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../api/helpers.js';
import { useGetSalesQuery } from '../../../api/saleApi.js';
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

export function SaleStatusBadge({ status }) {
  return <Badge tone={status === 'void' ? 'red' : 'green'}>{status === 'void' ? 'Void' : 'Completed'}</Badge>;
}

export default function SalesPage() {
  const navigate = useNavigate();
  const { can } = usePermission();
  const { page, setPage, search, setSearch, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetSalesQuery(params);

  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  const columns = [
    {
      key: 'id',
      header: 'Sale',
      render: (row) => <span className="font-medium text-slate-900">{shortId(row._id)}</span>,
    },
    { key: 'createdAt', header: 'Date', render: (row) => formatDateTime(row.createdAt) },
    { key: 'customer', header: 'Customer', render: (row) => row.customerId?.name ?? 'Walk-in' },
    { key: 'items', header: 'Items', align: 'right', render: (row) => row.items.length },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="font-medium">{formatPaisa(row.total)}</span>,
    },
    { key: 'status', header: 'Status', render: (row) => <SaleStatusBadge status={row.status} /> },
    { key: 'by', header: 'By', render: (row) => row.createdBy?.name ?? '—' },
  ];

  return (
    <>
      <PageHeader
        title="Sales"
        description="Every sale you have made. Open one to see items or void it."
        actions={
          <PermissionGate permission="sale:write">
            <Button icon={Plus} onClick={() => navigate('/sales/new')}>
              New sale
            </Button>
          </PermissionGate>
        }
      />
      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by sale number, e.g. A1B2C3" />
      </div>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load sales"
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
            onRowClick={(row) => navigate(`/sales/${row._id}`)}
            emptyTitle={params.search ? 'No matching sales' : 'No sales yet'}
            emptyDescription={
              params.search ? 'Check the sale number and try again.' : 'Your completed sales will appear here.'
            }
            emptyAction={
              !params.search && can('sale:write') ? (
                <Button icon={ShoppingCart} onClick={() => navigate('/sales/new')}>
                  New sale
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

// Customers ka page: list, search, naya banana, edit, delete. Categories page (features/categories) jaisa hi pattern hai,
// bas columns alag hain (naam, phone, email, address). Form fields Supplier/Customer dono ki ek jaisi hain.
// Server ka rule: jis customer ki sale ho chuki ho wo delete nahi hota (409), message toast mein aata hai.

import { useEffect, useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useDeleteCustomerMutation, useGetCustomersQuery } from '../../../api/customerApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import RowActions from '../../../components/common/RowActions.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatDate } from '../../../lib/format.js';
import CustomerFormDialog from '../components/CustomerFormDialog.jsx';

export default function CustomersPage() {
  const { can } = usePermission();
  const { page, setPage, search, setSearch, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetCustomersQuery(params);
  const [deleteCustomer, { isLoading: isDeleting }] = useDeleteCustomerMutation();

  const [dialog, setDialog] = useState(null); // null = band, { customer: null } = naya, { customer } = edit
  const [toDelete, setToDelete] = useState(null);

  // Aakhri page ki aakhri row delete ho jaye to ek page peeche aa jao
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  const confirmDelete = async () => {
    try {
      await deleteCustomer(toDelete._id).unwrap();
      toast.success('Customer deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToDelete(null);
    }
  };

  const isSearching = Boolean(params.search);

  const columns = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
    { key: 'phone', header: 'Phone', render: (row) => row.phone || '—' },
    { key: 'email', header: 'Email', render: (row) => row.email || '—' },
    {
      key: 'address',
      header: 'Address',
      render: (row) => <span className="line-clamp-1 max-w-xs">{row.address || '—'}</span>,
    },
    { key: 'createdAt', header: 'Added', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <RowActions
          permission="customer:write"
          name={row.name}
          onEdit={() => setDialog({ customer: row })}
          onDelete={() => setToDelete(row)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Customers"
        description="People and shops you sell to."
        actions={
          <PermissionGate permission="customer:write">
            <Button icon={Plus} onClick={() => setDialog({ customer: null })}>
              Add customer
            </Button>
          </PermissionGate>
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email or phone" />
      </div>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load customers"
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
            emptyTitle={isSearching ? 'No matching customers' : 'No customers yet'}
            emptyDescription={isSearching ? 'Try a different search.' : 'Add your first customer to get started.'}
            emptyAction={
              !isSearching && can('customer:write') ? (
                <Button icon={Users} onClick={() => setDialog({ customer: null })}>
                  Add customer
                </Button>
              ) : undefined
            }
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}

      <CustomerFormDialog open={Boolean(dialog)} customer={dialog?.customer ?? null} onClose={() => setDialog(null)} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete customer"
        message={`Delete "${toDelete?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </>
  );
}

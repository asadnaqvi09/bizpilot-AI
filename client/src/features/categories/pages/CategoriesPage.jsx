// Categories ka page: list, search, naya banana, edit, delete. Baqi CRUD pages (Suppliers, Customers, ...) isi pattern par hain.
//
// Pattern:
//   1. useListParams      : page + search ki state, aur server ko jane wale params
//   2. useGetCategoriesQuery(params) : list (cache RTK Query sambhalta hai; create/update/delete par khud dobara aati hai)
//   3. dialog state       : null = band, { category: null } = naya, { category } = edit
//   4. toDelete state     : jis category ko delete karna hai, ConfirmDialog ke liye
// Server ka rule: jis category mein products hon wo delete nahi hoti (409); wo message toast mein dikhta hai.

import { useEffect, useState } from 'react';
import { Plus, Tags } from 'lucide-react';
import { toast } from 'sonner';
import { useDeleteCategoryMutation, useGetCategoriesQuery } from '../../../api/categoryApi.js';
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
import CategoryFormDialog from '../components/CategoryFormDialog.jsx';

export default function CategoriesPage() {
  const { can } = usePermission();
  const { page, setPage, search, setSearch, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetCategoriesQuery(params);
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();

  const [dialog, setDialog] = useState(null); // null = band
  const [toDelete, setToDelete] = useState(null);

  // Aakhri page ki aakhri row delete ho jaye to ek page peeche aa jao (warna khali page dikhta)
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  const confirmDelete = async () => {
    try {
      await deleteCategory(toDelete._id).unwrap();
      toast.success('Category deleted');
    } catch (err) {
      toast.error(getErrorMessage(err)); // jaise "Category is used by products ..."
    } finally {
      setToDelete(null);
    }
  };

  const isSearching = Boolean(params.search);

  const columns = [
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium text-slate-900">{row.name}</span> },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="line-clamp-1 max-w-md">{row.description || '—'}</span>,
    },
    { key: 'createdAt', header: 'Created', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <RowActions
          permission="category:write"
          name={row.name}
          onEdit={() => setDialog({ category: row })}
          onDelete={() => setToDelete(row)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group your products, like Beverages or Cleaning."
        actions={
          <PermissionGate permission="category:write">
            <Button icon={Plus} onClick={() => setDialog({ category: null })}>
              Add category
            </Button>
          </PermissionGate>
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search categories" />
      </div>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load categories"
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
            emptyTitle={isSearching ? 'No matching categories' : 'No categories yet'}
            emptyDescription={isSearching ? 'Try a different search.' : 'Add your first category to organise products.'}
            emptyAction={
              !isSearching && can('category:write') ? (
                <Button icon={Tags} onClick={() => setDialog({ category: null })}>
                  Add category
                </Button>
              ) : undefined
            }
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}

      <CategoryFormDialog open={Boolean(dialog)} category={dialog?.category ?? null} onClose={() => setDialog(null)} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete category"
        message={`Delete "${toDelete?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </>
  );
}

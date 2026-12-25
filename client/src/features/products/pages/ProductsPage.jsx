// Products ka page: list, search, filters (category / status / low stock), naya, edit, delete.
// Categories page wala pattern hai (useListParams + Table + dialog), bas yahan filters bhi hain.
//
// Dashboard ka "Low stock" card /products?lowStock=true par bhejta hai. Is liye filters URL se shuru hote hain
// aur "Low stock only" badalne par URL bhi badalta hai (page refresh ya link share par filter bacha rehta hai).
// Category ka naam: product mein sirf categoryId aati hai, isliye categories ki list alag mangwa kar naam jorte hain.
// Server ka rule: jis product ki stock history ho wo delete nahi hota (409); uske liye "Inactive" kar do.

import { useEffect, useMemo, useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useGetCategoriesQuery } from '../../../api/categoryApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useDeleteProductMutation, useGetProductsQuery } from '../../../api/productApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import RowActions from '../../../components/common/RowActions.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { formatNumber } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import ProductFilters from '../components/ProductFilters.jsx';
import ProductFormDialog from '../components/ProductFormDialog.jsx';

// Stock ka rang: 0 = laal "Out of stock", threshold ya kam = peela "Low", baqi seedha number
export function StockBadge({ product }) {
  if (product.stock <= 0) return <Badge tone="red">Out of stock</Badge>;
  if (product.stock <= product.lowStockThreshold)
    return <Badge tone="yellow">Low · {formatNumber(product.stock)}</Badge>;
  return <span>{formatNumber(product.stock)}</span>;
}

export default function ProductsPage() {
  const { can } = usePermission();
  const [urlParams, setUrlParams] = useSearchParams();
  const { page, setPage, search, setSearch, filters, setFilters, params } = useListParams({
    initialFilters: { categoryId: '', isActive: '', lowStock: urlParams.get('lowStock') === 'true' ? 'true' : '' },
  });

  const { data, error, isLoading, isFetching, refetch } = useGetProductsQuery(params);
  const { data: categoryData } = useGetCategoriesQuery({ limit: 100 });
  const categories = useMemo(() => categoryData?.items ?? [], [categoryData]);
  const categoryNames = useMemo(() => new Map(categories.map((c) => [c._id, c.name])), [categories]);
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

  const [dialog, setDialog] = useState(null); // null = band, { product: null } = naya, { product } = edit
  const [toDelete, setToDelete] = useState(null);

  // Dashboard se aaye ho to URL ke lowStock se filter; filter badalne par URL bhi sath badlo
  const onFilterChange = (next) => {
    setFilters(next);
    if ('lowStock' in next) {
      const copy = new URLSearchParams(urlParams);
      if (next.lowStock === 'true') copy.set('lowStock', 'true');
      else copy.delete('lowStock');
      setUrlParams(copy, { replace: true });
    }
  };

  // Aakhri page ki aakhri row delete ho jaye to ek page peeche aa jao
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  const confirmDelete = async () => {
    try {
      await deleteProduct(toDelete._id).unwrap();
      toast.success('Product deleted');
    } catch (err) {
      toast.error(getErrorMessage(err)); // jaise "Product has stock history ... set isActive to false instead"
    } finally {
      setToDelete(null);
    }
  };

  const isFiltering = Boolean(params.search || params.categoryId || params.isActive || params.lowStock);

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
    { key: 'category', header: 'Category', render: (row) => categoryNames.get(row.categoryId) ?? '—' },
    { key: 'unitPrice', header: 'Price', align: 'right', render: (row) => formatPaisa(row.unitPrice) },
    {
      key: 'costPrice',
      header: 'Cost',
      align: 'right',
      render: (row) => (row.costPrice ? formatPaisa(row.costPrice) : '—'),
    },
    { key: 'stock', header: 'Stock', align: 'right', render: (row) => <StockBadge product={row} /> },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <Badge tone={row.isActive ? 'green' : 'gray'}>{row.isActive ? 'Active' : 'Inactive'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <RowActions
          permission="product:write"
          name={row.name}
          onEdit={() => setDialog({ product: row })}
          onDelete={() => setToDelete(row)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Products"
        description="What you sell: prices, stock levels and low stock alerts."
        actions={
          <PermissionGate permission="product:write">
            <Button icon={Plus} onClick={() => setDialog({ product: null })}>
              Add product
            </Button>
          </PermissionGate>
        }
      />

      <ProductFilters
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFilterChange={onFilterChange}
        categories={categories}
      />

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load products"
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
            emptyTitle={isFiltering ? 'No matching products' : 'No products yet'}
            emptyDescription={
              isFiltering ? 'Try changing the search or filters.' : 'Add your first product to start selling.'
            }
            emptyAction={
              !isFiltering && can('product:write') ? (
                <Button icon={Package} onClick={() => setDialog({ product: null })}>
                  Add product
                </Button>
              ) : undefined
            }
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}

      <ProductFormDialog
        open={Boolean(dialog)}
        product={dialog?.product ?? null}
        categories={categories}
        onClose={() => setDialog(null)}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete product"
        message={`Delete "${toDelete?.name}"? Products that already have stock history cannot be deleted; mark them Inactive instead.`}
        confirmLabel="Delete"
      />
    </>
  );
}

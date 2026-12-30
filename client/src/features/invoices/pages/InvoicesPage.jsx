// Invoice scan: supplier ke bill ki tasveer ya PDF upload karo, AI uski lines padhta hai, phir tum check kar ke purchase banate ho.
// AI kuch khud save nahi karta: har scan "Review" mein aata hai. Purchase aur stock tabhi badalte hain jab tum review page par Create purchase dabao.
// Asli file save nahi hoti. Upload AI ki roz ki limit mein 1 request ginta hai. Sirf 'invoice:write' wale upload kar sakte hain.

import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanText } from 'lucide-react';
import { toast } from 'sonner';
import { useGetInvoiceScansQuery, useUploadInvoiceMutation } from '../../../api/invoiceApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { formatDateTime } from '../../../lib/format.js';
import { formatPaisa } from '../../../lib/money.js';
import { STATUS } from '../status.js';

const MAX_MB = 8;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export default function InvoicesPage() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { setPage, params } = useListParams({ limit: 20 });
  const { data, error, isLoading, isFetching, refetch } = useGetInvoiceScansQuery(params);
  const [upload, { isLoading: uploading }] = useUploadInvoiceMutation();

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // wahi file dobara chunni ho to bhi change chale
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error('Please choose a PDF, JPG, PNG or WebP file.');
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`File is too large (max ${MAX_MB} MB).`);
    try {
      const scan = await upload(file).unwrap();
      toast.success('Invoice read. Please check it before creating the purchase.');
      navigate(`/invoices/${scan.id}`);
    } catch (uploadError) {
      toast.error(getErrorMessage(uploadError));
    }
  }

  const columns = [
    {
      key: 'invoice',
      header: 'Invoice',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">{row.supplierName || 'Unknown supplier'}</div>
          <div className="text-xs text-slate-500">{row.invoiceNumber ? `No. ${row.invoiceNumber}` : row.fileName}</div>
        </div>
      ),
    },
    { key: 'lines', header: 'Lines', align: 'right', render: (row) => row.items.length },
    {
      key: 'total',
      header: 'Total on invoice',
      align: 'right',
      render: (row) => (row.extractedTotal === null ? '—' : formatPaisa(row.extractedTotal)),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Badge>,
    },
    { key: 'createdAt', header: 'Scanned', render: (row) => formatDateTime(row.createdAt) },
  ];

  return (
    <>
      <PageHeader
        title="Invoice scan"
        description="Upload a supplier bill. The AI reads it and you check it before anything is saved."
        actions={
          <PermissionGate permission="invoice:write">
            <input ref={inputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} />
            <Button icon={ScanText} loading={uploading} onClick={() => inputRef.current?.click()}>
              {uploading ? 'Reading invoice...' : 'Scan invoice'}
            </Button>
          </PermissionGate>
        }
      />

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load scans"
            description={getErrorMessage(error)}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        </div>
      ) : (
        <>
          <Table
            columns={columns}
            rows={data?.items}
            rowKey={(row) => row.id}
            onRowClick={(row) => navigate(`/invoices/${row.id}`)}
            loading={isLoading}
            fetching={isFetching}
            emptyTitle="No invoices scanned yet"
            emptyDescription="Take a photo of a supplier bill or upload a PDF (up to 8 MB)."
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}
    </>
  );
}

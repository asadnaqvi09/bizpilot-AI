// Documents ka page: PDF/Excel upload, list, delete, aur documents mein search.
// Upload/delete sirf wo kar sakte hain jin ke paas 'document:write' ho (owner, admin, manager); staff sirf dekh sakta hai.
// Server file save nahi karta, sirf uska text tukron mein rakhta hai (is liye "chunks" ka column).

import { useEffect, useState } from 'react';
import { FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  useDeleteDocumentMutation,
  useGetDocumentsQuery,
  useUploadDocumentMutation,
} from '../../../api/documentApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { formatDate } from '../../../lib/format.js';
import { formatBytes, validateDocumentFile } from '../../../lib/files.js';
import DocumentSearch from '../components/DocumentSearch.jsx';
import UploadDropzone from '../components/UploadDropzone.jsx';

const STATUS = {
  ready: { tone: 'green', label: 'Ready' },
  processing: { tone: 'yellow', label: 'Processing' },
  failed: { tone: 'red', label: 'Failed' },
};

export default function DocumentsPage() {
  const [page, setPage] = useState(1);
  const { data, error, isLoading, isFetching, refetch } = useGetDocumentsQuery({ page, limit: 20 });
  const [uploadDocument, { isLoading: isUploading }] = useUploadDocumentMutation();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation();
  const [toDelete, setToDelete] = useState(null);

  // Aakhri page ki aakhri row delete ho jaye to ek page peeche aa jao
  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  const handleFile = async (file) => {
    const problem = validateDocumentFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      const document = await uploadDocument(file).unwrap();
      toast.success(`"${document.filename}" is ready (${document.chunkCount} sections).`);
      setPage(1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteDocument(toDelete.id).unwrap();
      toast.success('Document deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToDelete(null);
    }
  };

  const columns = [
    {
      key: 'filename',
      header: 'Document',
      render: (row) => {
        const Icon = row.fileType === 'xlsx' ? FileSpreadsheet : FileText;
        return (
          <span className="flex items-center gap-2 font-medium text-slate-900">
            <Icon size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
            <span className="line-clamp-1 max-w-xs break-all">{row.filename}</span>
          </span>
        );
      },
    },
    { key: 'fileType', header: 'Type', render: (row) => row.fileType.toUpperCase() },
    { key: 'sizeBytes', header: 'Size', render: (row) => formatBytes(row.sizeBytes) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const status = STATUS[row.status] ?? STATUS.failed;
        return <Badge tone={status.tone}>{status.label}</Badge>;
      },
    },
    { key: 'chunkCount', header: 'Sections', align: 'right' },
    { key: 'uploadedBy', header: 'Uploaded by', render: (row) => row.uploadedBy || '—' },
    { key: 'createdAt', header: 'Added', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <PermissionGate permission="document:write">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setToDelete(row)}
              aria-label={`Delete ${row.filename}`}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </PermissionGate>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Documents"
        description="Upload price lists, policies or contracts. The AI assistant can then answer questions from them."
      />

      <PermissionGate permission="document:write">
        <UploadDropzone onFile={handleFile} uploading={isUploading} />
      </PermissionGate>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load documents"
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
            loading={isLoading}
            fetching={isFetching}
            emptyTitle="No documents yet"
            emptyDescription="Upload a PDF or Excel file to let the AI assistant answer from it."
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}

      <DocumentSearch />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete document"
        message={`Delete "${toDelete?.filename}"? The assistant will no longer be able to use it.`}
        confirmLabel="Delete"
      />
    </>
  );
}

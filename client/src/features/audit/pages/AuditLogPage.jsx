// Audit log: "kis ne kya kiya" ki history (naya pehle). Sirf audit:read walay (owner, admin) dekh sakte hain.
// Server har important kaam (sale, purchase, stock adjust, user/product badalna, login, ...) ki ek row likhta hai; yahan sirf parhte hain.
// Sale/Purchase wali rows par number click karo to unka detail page khulta hai. Logs badle ya mitaye nahi ja sakte.

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useGetAuditLogsQuery } from '../../../api/auditApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { useListParams } from '../../../hooks/useListParams.js';
import { auditDetails, auditLabel, auditLink } from '../../../lib/audit.js';
import { formatDateTime, shortId } from '../../../lib/format.js';

const columns = [
  { key: 'createdAt', header: 'When', render: (row) => formatDateTime(row.createdAt) },
  {
    key: 'who',
    header: 'Who',
    render: (row) =>
      row.userId?.name ? (
        <div>
          <div className="font-medium text-slate-900">{row.userId.name}</div>
          <div className="text-xs text-slate-500">{row.userId.email}</div>
        </div>
      ) : (
        '—'
      ),
  },
  {
    key: 'action',
    header: 'Action',
    render: (row) => <span className="font-medium text-slate-900">{auditLabel(row.action)}</span>,
  },
  {
    key: 'item',
    header: 'Item',
    render: (row) => {
      const link = auditLink(row.entity, row.entityId);
      if (link) {
        return (
          <Link to={link} className="text-brand-700 hover:underline">
            {row.entity} {shortId(row.entityId)}
          </Link>
        );
      }
      return row.entity ?? '—';
    },
  },
  {
    key: 'details',
    header: 'Details',
    render: (row) => <span className="line-clamp-2 max-w-sm">{auditDetails(row.metadata)}</span>,
  },
];

export default function AuditLogPage() {
  const { page, setPage, params } = useListParams({ limit: 25 });
  const { data, error, isLoading, isFetching, refetch } = useGetAuditLogsQuery(params);

  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  return (
    <>
      <PageHeader title="Audit log" description="A permanent record of who did what in your business." />
      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load audit log"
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
            emptyTitle="No activity yet"
            emptyDescription="Actions like sales, purchases and user changes will be recorded here."
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}
    </>
  );
}

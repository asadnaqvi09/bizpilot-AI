// Users ka page: team ke log, unke roles aur status. Naya banana, edit, deactivate / reactivate.
// Dikhna user:read walon ko (owner, admin, manager); badalna sirf user:write walon ko (owner, admin).
//
// Server ke rules jo UI mein bhi dikhte hain (server hi asal rok-tok karta hai):
//   - Owner ka account koi nahi badal sakta (na role, na deactivate): uski row par koi action nahi.
//   - Admin ke account ko sirf owner manage kar sakta hai.
//   - Apna account deactivate nahi kar sakte.
//   - User kabhi delete nahi hota: "Deactivate" us ko sab devices se logout kar deta hai aur login band; history bachi rehti hai.
//     Wapas chalu karna ho to "Reactivate".

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAppSelector } from '../../../app/hooks.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useDeactivateUserMutation, useGetUsersQuery, useUpdateUserMutation } from '../../../api/userApi.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import PermissionGate from '../../../components/common/PermissionGate.jsx';
import SearchInput from '../../../components/common/SearchInput.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import Table from '../../../components/ui/Table.jsx';
import { selectCurrentUser } from '../../auth/authSlice.js';
import { useListParams } from '../../../hooks/useListParams.js';
import { usePermission } from '../../../hooks/usePermission.js';
import { capitalize, formatDate } from '../../../lib/format.js';
import UserFormDialog from '../components/UserFormDialog.jsx';

const ROLE_TONE = { owner: 'blue', admin: 'yellow', manager: 'gray', staff: 'gray' };

export default function UsersPage() {
  const { can } = usePermission();
  const actor = useAppSelector(selectCurrentUser);
  const { page, setPage, search, setSearch, params } = useListParams();
  const { data, error, isLoading, isFetching, refetch } = useGetUsersQuery(params);
  const [deactivateUser, { isLoading: isDeactivating }] = useDeactivateUserMutation();
  const [updateUser] = useUpdateUserMutation();

  const [dialog, setDialog] = useState(null); // null = band, { user: null } = naya, { user } = edit
  const [toDeactivate, setToDeactivate] = useState(null);
  const [busyId, setBusyId] = useState(null); // reactivate chal raha ho to wo row

  useEffect(() => {
    if (data && data.items.length === 0 && page > 1) setPage(page - 1);
  }, [data, page, setPage]);

  // Kya actor is row ko badal sakta hai? (UI ka hint; server dobara check karta hai)
  const canManage = (row) =>
    can('user:write') && row.role !== 'owner' && (actor?.role === 'owner' || !['owner', 'admin'].includes(row.role));
  const isSelf = (row) => row._id === actor?.id;

  const confirmDeactivate = async () => {
    try {
      await deactivateUser(toDeactivate._id).unwrap();
      toast.success('User deactivated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToDeactivate(null);
    }
  };

  const reactivate = async (row) => {
    setBusyId(row._id);
    try {
      await updateUser({ id: row._id, isActive: true }).unwrap();
      toast.success('User reactivated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <div className="font-medium text-slate-900">
            {row.name}
            {isSelf(row) && <span className="ml-2 text-xs font-normal text-slate-500">(you)</span>}
          </div>
          <div className="text-xs text-slate-500">{row.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <Badge tone={ROLE_TONE[row.role] ?? 'gray'}>{capitalize(row.role)}</Badge>,
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row) => <Badge tone={row.isActive ? 'green' : 'red'}>{row.isActive ? 'Active' : 'Deactivated'}</Badge>,
    },
    { key: 'createdAt', header: 'Added', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        canManage(row) && (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setDialog({ user: row })}
              aria-label={`Edit ${row.name}`}
            >
              Edit
            </Button>
            {row.isActive && !isSelf(row) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setToDeactivate(row)}
                aria-label={`Deactivate ${row.name}`}
              >
                Deactivate
              </Button>
            )}
            {!row.isActive && (
              <Button
                size="sm"
                variant="ghost"
                loading={busyId === row._id}
                onClick={() => reactivate(row)}
                aria-label={`Reactivate ${row.name}`}
              >
                Reactivate
              </Button>
            )}
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Users"
        description="People who can sign in to your business."
        actions={
          <PermissionGate permission="user:write">
            <Button icon={Plus} onClick={() => setDialog({ user: null })}>
              Add user
            </Button>
          </PermissionGate>
        }
      />

      <div className="mb-4 max-w-sm">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email" />
      </div>

      {error && !data ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="Could not load users"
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
            emptyTitle={params.search ? 'No matching users' : 'No users yet'}
            emptyDescription={params.search ? 'Try a different search.' : 'Add your team members here.'}
          />
          <Pagination pagination={data?.pagination} onPageChange={setPage} />
        </>
      )}

      <UserFormDialog
        open={Boolean(dialog)}
        user={dialog?.user ?? null}
        actor={actor}
        onClose={() => setDialog(null)}
      />

      <ConfirmDialog
        open={Boolean(toDeactivate)}
        onClose={() => setToDeactivate(null)}
        onConfirm={confirmDeactivate}
        loading={isDeactivating}
        title="Deactivate user"
        message={`${toDeactivate?.name} will be signed out everywhere and cannot sign in until you reactivate the account. Their past work stays in the records.`}
        confirmLabel="Deactivate"
      />
    </>
  );
}

// Upar ki patti: (chhoti screen par) menu button, business ka naam, login user ka naam + role, aur Logout.
// Logout: server par refresh token revoke hota hai, local session aur cache saaf hota hai, phir ProtectedRoute
// khud /login par bhej deta hai.

import { LogOut, Menu } from 'lucide-react';
import { useLogoutMutation } from '../../api/authApi.js';
import { useAppSelector } from '../../app/hooks.js';
import { selectCurrentUser, selectOrganization } from '../../features/auth/authSlice.js';
import { capitalize } from '../../lib/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';

export default function Topbar({ onMenuClick }) {
  const user = useAppSelector(selectCurrentUser);
  const organization = useAppSelector(selectOrganization);
  const [logout, { isLoading }] = useLogoutMutation();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className="truncate text-sm font-semibold text-slate-900">{organization?.name}</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        {user?.role && <Badge tone="blue">{capitalize(user.role)}</Badge>}
        <Button variant="secondary" size="sm" icon={LogOut} loading={isLoading} onClick={() => logout()}>
          Logout
        </Button>
      </div>
    </header>
  );
}

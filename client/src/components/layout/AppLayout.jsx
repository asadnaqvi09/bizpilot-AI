// Login ke baad ke har page ka dhancha: left Sidebar + upar Topbar + beech mein page (Outlet).
// sidebarOpen sirf chhoti screen ke liye hai (badi screen par sidebar hamesha khula rehta hai).

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks.js';
import { selectOrganization } from '../../features/auth/authSlice.js';
import { setMoneySettings } from '../../lib/money.js';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const organization = useAppSelector(selectOrganization);

  // Business ki currency/locale pages banne se PEHLE lagti hai; settings badlen to key badalti hai aur pages naye sire se bante hain.
  setMoneySettings(organization);

  return (
    <div className="min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main key={`${organization?.currency}-${organization?.locale}`} className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

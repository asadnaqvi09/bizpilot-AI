// Route ka darwaza. Do component:
//
// ProtectedRoute: sirf login wale ko andar jane deta hai.
//   - status 'checking' (cookie se session check ho raha hai): spinner (login page par nahi bhejta)
//   - login nahi: /login par bhejta hai, aur yaad rakhta hai user kahan jana chahta tha (login ke baad wahin wapas)
//   - permission prop diya aur user ke paas nahi: "No access" page
// GuestRoute: login/register page. Pehle se login ho to andar bhej deta hai (jahan se aaya tha, warna dashboard).
//   "Jahan se aaya tha" par sirf wohi user wapas jata hai jo pehle login tha (session expire hua). Logout ke baad doosra user
//   login kare to usay pichle user ka page nahi, dashboard milta hai (isliye redirect ke sath purane user ki id bhi yaad rakhte hain).
//
// Ye sirf UI ka darwaza hai. Asli suraksha server karta hai: har API par token aur permission dobara check hoti hai.

import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAppSelector } from '../../app/hooks.js';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { usePermission } from '../../hooks/usePermission.js';
import { selectAuthStatus, selectCurrentUser } from './authSlice.js';

// Aakhri login user ki id (logout/expire ke baad bhi yaad rehti hai, kyunke auth slice saaf ho chuka hota hai)
let lastUserId = null;

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner size={32} />
    </div>
  );
}

export default function ProtectedRoute({ permission, children }) {
  const status = useAppSelector(selectAuthStatus);
  const user = useAppSelector(selectCurrentUser);
  const { can } = usePermission();
  const location = useLocation();

  useEffect(() => {
    if (status === 'authenticated' && user?.id) lastUserId = user.id;
  }, [status, user?.id]);

  if (status === 'checking') return <FullScreenSpinner />;
  if (status !== 'authenticated')
    return <Navigate to="/login" replace state={{ from: location, userId: lastUserId }} />;

  if (permission && !can(permission)) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="You don't have access to this page"
        description="Ask the business owner to give your account the permission you need."
      />
    );
  }

  // children diye hon to wohi, warna nested routes (Outlet)
  return children ?? <Outlet />;
}

export function GuestRoute({ children }) {
  const status = useAppSelector(selectAuthStatus);
  const user = useAppSelector(selectCurrentUser);
  const location = useLocation();

  if (status === 'checking') return <FullScreenSpinner />;
  if (status === 'authenticated') {
    const sameUser = location.state?.userId && location.state.userId === user?.id;
    return <Navigate to={sameUser ? location.state.from.pathname : '/'} replace />;
  }
  return children;
}

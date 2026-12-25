// Agar koi page chalte chalte crash ho jaye (code ki ghalti ya aprarat data) to poori screen safed nahi hoti:
// router isi component ko dikhata hai (router.jsx mein `errorElement`). User "Reload page" ya "Go to dashboard" kar sakta hai.
// Asli error browser console mein bhi likha jata hai, taake developer dekh sake.

import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import Button from '../ui/Button.jsx';
import EmptyState from '../ui/EmptyState.jsx';

export default function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    console.error('Route error:', error);
  }, [error]);

  const description = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'The page ran into an unexpected problem. Reloading usually fixes it.';

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        description={description}
        action={
          <div className="flex gap-2">
            <Button onClick={() => window.location.reload()}>Reload page</Button>
            <Button variant="secondary" onClick={() => window.location.assign('/')}>
              Go to dashboard
            </Button>
          </div>
        }
      />
    </div>
  );
}

// App ka root. Teen kaam:
//   1. useAuthBootstrap: page khulte hi cookie se purana login wapas laata hai
//   2. RouterProvider  : URL ke hisaab se page dikhata hai (routes app/router.jsx mein hain)
//   3. Toaster         : success/error ke chhote popups (toast.success('Saved'), toast.error(...)) kahin se bhi

import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'sonner';
import { router } from './app/router.jsx';
import { useAuthBootstrap } from './hooks/useAuthBootstrap.js';

export default function App() {
  useAuthBootstrap();

  return (
    <>
      <RouterProvider router={router} />
      <Toaster richColors closeButton position="top-right" />
    </>
  );
}

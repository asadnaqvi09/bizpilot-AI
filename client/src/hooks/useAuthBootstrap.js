// App khulte hi ek dafa chalta hai: cookie se purana session wapas laata hai (refresh token -> naya token -> profile).
// Jab tak ye chal raha hai status 'checking' rehta hai, aur ProtectedRoute user ko login page par nahi bhejta.

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { authApi } from '../api/authApi.js';
import { selectAuthStatus } from '../features/auth/authSlice.js';

// Module level promise: React StrictMode (dev) effect do dafa chalata hai. Do parallel refresh calls server par
// "token reuse" samjhe jate hain aur login family revoke ho jati hai, isliye restore sirf EK dafa chalta hai.
let bootstrapPromise = null;

export function useAuthBootstrap() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status !== 'checking' || bootstrapPromise) return;
    bootstrapPromise = Promise.resolve(dispatch(authApi.endpoints.restoreSession.initiate()));
  }, [status, dispatch]);

  return { status, isChecking: status === 'checking' };
}

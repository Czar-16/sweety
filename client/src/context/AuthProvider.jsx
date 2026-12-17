import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { AuthContext } from './auth.js';

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(undefined);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const expire = useCallback(() => setAccount(null), []);

  useEffect(() => {
    const controller = new AbortController();
    api('/auth/me', { signal: controller.signal }).then(setAccount).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) setAccount(null);
      else setError('Sweety could not connect. Please try again.');
    });
    return () => controller.abort();
  }, [attempt]);

  async function authenticate(action, credentials) {
    const result = await api(`/auth/${action}`, { method: 'POST', body: credentials });
    setAccount(result);
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    setAccount(null);
  }

  function retry() {
    setAccount(undefined);
    setError('');
    setAttempt((value) => value + 1);
  }

  return <AuthContext.Provider value={{
    account, error, authenticate, logout, retry, expire,
  }}>{children}</AuthContext.Provider>;
}

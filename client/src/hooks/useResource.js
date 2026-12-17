import { useEffect, useState } from 'react';
import { useAuth } from '../context/auth.js';
import { api } from '../services/api.js';

export function useResource(path, { envelope = false } = {}) {
  const { expire } = useAuth();
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState(null);
  const key = `${revision}:${path}`;

  useEffect(() => {
    const controller = new AbortController();
    api(path, { signal: controller.signal, envelope }).then((data) => setResponse({ key, data })).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) expire();
      else setResponse({ key, error: error.message || 'Unable to load data.' });
    });
    return () => controller.abort();
  }, [envelope, expire, key, path]);

  const current = response?.key === key ? response : {};
  return { ...current, loading: !current.error && current.data === undefined, refresh: () => setRevision((value) => value + 1) };
}

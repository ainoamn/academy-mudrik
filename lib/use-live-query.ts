'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, peekApi } from './api-client';
import { subscribeCache, subscribeLive } from './live-store';

export function useLiveQuery<T>(path: string | null) {
  const [data, setData] = useState<T | null>(() => (path ? peekApi<T>(path) ?? null : null));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!path) return;
    try {
      const next = await api<T>(path);
      setData(next);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل البيانات.');
    }
  }, [path]);

  useEffect(() => {
    if (!path) return;
    const cached = peekApi<T>(path);
    if (cached) setData(cached);
    void load();
    const stopCache = subscribeCache(path, () => {
      const next = peekApi<T>(path);
      if (next) setData(next);
    });
    const stopLive = subscribeLive(() => { void load(); });
    return () => {
      stopCache();
      stopLive();
    };
  }, [path, load]);

  return { data, error, load, setError, setData };
}

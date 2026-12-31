import { cachedGet, invalidateCache, peekCache, prefetchGet, refreshGet } from './live-store';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'content-type': 'application/json' }),
      ...(init?.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'تعذر تنفيذ العملية.');
  }
  return data as T;
}

export function peekApi<T>(path: string) {
  return peekCache<T>(path);
}

export function prefetchApi(path: string) {
  prefetchGet(path, () => request(path));
}

export async function prefetchApiAsync(path: string) {
  if (peekCache(path)) return;
  await refreshGet(path, () => request(path)).catch(() => undefined);
}

export function prefetchIdle(paths: string[]) {
  let index = 0;
  const step = async () => {
    if (index >= paths.length) return;
    await prefetchApiAsync(paths[index]);
    index += 1;
    window.setTimeout(() => { void step(); }, 40);
  };
  window.setTimeout(() => { void step(); }, 400);
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase();
  if (method === 'GET' && !init?.body) {
    return cachedGet(path, () => request<T>(path));
  }
  const data = await request<T>(path, init);
  invalidateCache();
  return data;
}

export async function revalidateApi(path: string) {
  return refreshGet(path, () => request(path));
}

export async function revalidateAllApi() {
  const { revalidateAll } = await import('./live-store');
  await revalidateAll((path) => request(path));
}

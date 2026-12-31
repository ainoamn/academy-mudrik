type CacheEntry = { data: unknown; at: number };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Map<string, Set<() => void>>();
const globalListeners = new Set<() => void>();
const liveListeners = new Set<() => void>();

function notify(path: string) {
  listeners.get(path)?.forEach((listener) => listener());
  globalListeners.forEach((listener) => listener());
}

export function peekCache<T>(path: string): T | undefined {
  return cache.get(path)?.data as T | undefined;
}

export function writeCache(path: string, data: unknown) {
  cache.set(path, { data, at: Date.now() });
  notify(path);
}

export function subscribeCache(path: string, listener: () => void) {
  const set = listeners.get(path) || new Set();
  set.add(listener);
  listeners.set(path, set);
  return () => {
    set.delete(listener);
  };
}

export function subscribeAll(listener: () => void) {
  globalListeners.add(listener);
  return () => {
    globalListeners.delete(listener);
  };
}

export function notifyLiveChange() {
  liveListeners.forEach((listener) => listener());
}

export function subscribeLive(listener: () => void) {
  liveListeners.add(listener);
  return () => {
    liveListeners.delete(listener);
  };
}

export function invalidateCache(match?: string) {
  if (!match) {
    cache.clear();
    inflight.clear();
    notify('*');
    return;
  }
  for (const key of [...cache.keys()]) {
    if (key.includes(match)) cache.delete(key);
  }
  notify(match);
}

export async function cachedGet<T>(path: string, loader: () => Promise<T>, revalidate = true): Promise<T> {
  const hit = cache.get(path);
  if (hit) {
    if (revalidate) void refreshGet(path, loader);
    return hit.data as T;
  }
  return refreshGet(path, loader);
}

export async function refreshGet<T>(path: string, loader: () => Promise<T>): Promise<T> {
  const pending = inflight.get(path) as Promise<T> | undefined;
  if (pending) return pending;
  const request = loader()
    .then((data) => {
      writeCache(path, data);
      return data;
    })
    .finally(() => {
      inflight.delete(path);
    });
  inflight.set(path, request);
  return request;
}

export function prefetchGet(path: string, loader: () => Promise<unknown>) {
  if (cache.has(path) || inflight.has(path)) return;
  void refreshGet(path, loader).catch(() => undefined);
}

export async function revalidateAll(loaderFor: (path: string) => Promise<unknown>) {
  await Promise.all([...cache.keys()].map((path) => refreshGet(path, () => loaderFor(path)).catch(() => undefined)));
}

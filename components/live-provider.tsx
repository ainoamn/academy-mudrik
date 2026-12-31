'use client';

import { useEffect } from 'react';
import { prefetchApi } from '@/lib/api-client';
import { notifyLiveChange } from '@/lib/live-store';
import { PUBLIC_PREFETCH } from '@/lib/prefetch-map';

export function LiveProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    PUBLIC_PREFETCH.forEach((path) => prefetchApi(path));
    let revision = -1;
    let source: EventSource | null = null;
    let poll = 0;
    let closed = false;
    let busy = false;

    async function apply(next: number) {
      if (revision >= 0 && next !== revision) {
        notifyLiveChange();
      }
      revision = next;
    }

    async function pollOnce() {
      if (busy || closed) return;
      busy = true;
      try {
        const response = await fetch('/api/live', { cache: 'no-store' });
        const data = await response.json();
        if (typeof data.revision === 'number') await apply(data.revision);
      } catch {
        // Keep the last known view if the live check fails.
      } finally {
        busy = false;
      }
    }

    function startPoll() {
      if (poll) return;
      void pollOnce();
      poll = window.setInterval(() => { void pollOnce(); }, 2000);
    }

    try {
      source = new EventSource('/api/live/stream');
      source.onmessage = (event) => {
        const data = JSON.parse(event.data) as { revision?: number };
        if (typeof data.revision === 'number') void apply(data.revision);
      };
      source.onerror = () => {
        source?.close();
        source = null;
        if (!closed) startPoll();
      };
    } catch {
      startPoll();
    }

    const onVisible = () => { if (!document.hidden) void pollOnce(); };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      closed = true;
      source?.close();
      if (poll) window.clearInterval(poll);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return children;
}

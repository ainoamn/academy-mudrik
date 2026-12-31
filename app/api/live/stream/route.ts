import { readLiveRevision } from '@/lib/live-pulse';

export const dynamic = 'force-dynamic';

export async function GET() {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream({
    async start(controller) {
      let last = -1;
      const push = async () => {
        try {
          const revision = await readLiveRevision();
          if (revision !== last) {
            last = revision;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ revision })}\n\n`));
          } else {
            controller.enqueue(encoder.encode(`: ping\n\n`));
          }
        } catch {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        }
      };
      await push();
      timer = setInterval(() => { void push(); }, 1000);
    },
    cancel() {
      if (timer) clearInterval(timer);
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

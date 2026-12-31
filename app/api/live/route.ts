import { jsonOk } from '@/lib/http';
import { readLiveRevision } from '@/lib/live-pulse';

export const dynamic = 'force-dynamic';

export async function GET() {
  return jsonOk({ revision: await readLiveRevision(), at: Date.now() });
}

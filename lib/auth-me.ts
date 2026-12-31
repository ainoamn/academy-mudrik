type AuthMe = { user?: { id?: string; email?: string } | null; unreadNotifications?: number };

let pending: Promise<AuthMe> | null = null;
let cached: { at: number; data: AuthMe } | null = null;

export async function fetchAuthMe(force = false): Promise<AuthMe> {
  if (!force && cached && Date.now() - cached.at < 15000) return cached.data;
  if (!force && pending) return pending;
  pending = fetch('/api/auth/me', { cache: 'no-store', credentials: 'include' })
    .then(async (response) => (response.ok ? response.json() : { user: null }))
    .then((data: AuthMe) => {
      cached = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

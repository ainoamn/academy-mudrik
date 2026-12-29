import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { DEFAULT_IDENTITY_ISSUER } from './identity-public';

export const BHD_OAUTH_STATE_COOKIE = 'bhd_oauth_state';

export type BhdOAuthState = {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  redirectUri: string;
};

export type IdentityProfile = {
  sub: string;
  email: string;
  name: string;
  phone?: string | null;
  picture?: string | null;
};

export function identityIssuer(): string {
  return (process.env.BHD_IDENTITY_ISSUER?.trim() || DEFAULT_IDENTITY_ISSUER).replace(/\/$/, '');
}

export function oauthClientId(): string {
  return process.env.BHD_OAUTH_CLIENT_ID?.trim() || '';
}

export function oauthClientSecret(): string {
  return process.env.BHD_OAUTH_CLIENT_SECRET?.trim() || '';
}

export function identityTokenSecret(): string {
  return process.env.BHD_IDENTITY_TOKEN_SECRET?.trim() || process.env.IDENTITY_TOKEN_SECRET?.trim() || '';
}

export function isSsoConfigured(): boolean {
  return Boolean(oauthClientId());
}

export function configuredRedirectUri(): string | null {
  const configured = process.env.BHD_OAUTH_REDIRECT_URI?.trim();
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function oauthRedirectUri(origin: string): string {
  return configuredRedirectUri() ?? `${origin.replace(/\/$/, '')}/api/auth/bhd/callback`;
}

export function canonicalAuthOrigin(requestOrigin: string): string | null {
  const configured = configuredRedirectUri();
  if (!configured) return null;
  try {
    const origin = new URL(configured).origin;
    if (origin === new URL(requestOrigin).origin) return null;
    return origin;
  } catch {
    return null;
  }
}

export function randomUrlToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function sha256Base64Url(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

export function isSafeNextPath(value: string | null | undefined): value is string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('://') || value.includes('\\')) {
    return false;
  }
  return true;
}

export function safeReturnPath(value: string | null | undefined): string {
  return isSafeNextPath(value) ? value : '/';
}

export function oauthStateCookieOptions(maxAge = 5 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<{ idToken: string; accessToken: string }> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirectUri,
    client_id: oauthClientId(),
    code_verifier: input.codeVerifier,
  });
  const secret = oauthClientSecret();
  if (secret) body.set('client_secret', secret);
  const tokenRes = await fetch(`${identityIssuer()}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
    cache: 'no-store',
  });
  if (!tokenRes.ok) throw new Error(`token_${tokenRes.status}`);
  const tokens = (await tokenRes.json()) as { id_token?: string; access_token?: string };
  if (!tokens.id_token || !tokens.access_token) throw new Error('empty_token');
  return { idToken: tokens.id_token, accessToken: tokens.access_token };
}

function decodeJwtPart(part: string): Record<string, unknown> | null {
  try {
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function verifyHs256(token: string, secret: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const header = decodeJwtPart(parts[0]);
  if (!header || header.alg !== 'HS256') return null;
  const expected = createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest();
  const actual = Buffer.from(parts[2], 'base64url');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return decodeJwtPart(parts[1]);
}

function audienceMatches(aud: unknown, clientId: string): boolean {
  if (typeof aud === 'string') return aud === clientId;
  return Array.isArray(aud) && aud.includes(clientId);
}

function profileFromClaims(payload: Record<string, unknown>, nonce: string): IdentityProfile {
  if (payload.nonce !== nonce) throw new Error('nonce');
  const iss = typeof payload.iss === 'string' ? payload.iss.replace(/\/$/, '') : '';
  if (iss !== identityIssuer()) throw new Error('iss');
  if (!audienceMatches(payload.aud, oauthClientId())) throw new Error('aud');
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  if (exp * 1000 <= Date.now()) throw new Error('exp');
  if (payload.email_verified !== true) throw new Error('email_verified');
  const sub = typeof payload.sub === 'string' ? payload.sub : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  if (!sub || !email) throw new Error('claims');
  return {
    sub,
    email,
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : email,
    phone: typeof payload.phone_number === 'string' ? payload.phone_number : null,
    picture: typeof payload.picture === 'string' ? payload.picture : null,
  };
}

async function profileFromUserinfo(accessToken: string, idPayload: Record<string, unknown>, nonce: string): Promise<IdentityProfile> {
  if (idPayload.nonce !== nonce) throw new Error('nonce');
  const response = await fetch(`${identityIssuer()}/oauth/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`userinfo_${response.status}`);
  const info = (await response.json()) as Record<string, unknown>;
  if (info.email_verified !== true && idPayload.email_verified !== true) throw new Error('email_verified');
  const sub = typeof info.sub === 'string' ? info.sub : typeof idPayload.sub === 'string' ? idPayload.sub : '';
  const emailRaw = typeof info.email === 'string' ? info.email : typeof idPayload.email === 'string' ? idPayload.email : '';
  const email = emailRaw.trim().toLowerCase();
  if (!sub || !email) throw new Error('claims');
  const nameRaw = typeof info.name === 'string' ? info.name : typeof idPayload.name === 'string' ? idPayload.name : email;
  return {
    sub,
    email,
    name: nameRaw.trim() || email,
    phone: typeof info.phone_number === 'string' ? info.phone_number : null,
    picture: typeof info.picture === 'string' ? info.picture : null,
  };
}

export async function readVerifiedIdentityProfile(
  idToken: string,
  nonce: string,
  accessToken: string,
): Promise<IdentityProfile> {
  const parts = idToken.split('.');
  const unsigned = parts.length === 3 ? decodeJwtPart(parts[1]) : null;
  if (!unsigned) throw new Error('id_token');

  const secret = identityTokenSecret();
  if (secret) {
    const verified = verifyHs256(idToken, secret);
    if (verified) return profileFromClaims(verified, nonce);
  }

  return profileFromUserinfo(accessToken, unsigned, nonce);
}

export function endSessionUrl(origin: string, all = false): string {
  const url = new URL('/oauth/end-session', identityIssuer());
  url.searchParams.set('post_logout_redirect_uri', `${origin.replace(/\/$/, '')}/`);
  const clientId = oauthClientId();
  if (clientId) url.searchParams.set('client_id', clientId);
  if (all) url.searchParams.set('all', '1');
  return url.toString();
}

export function startPath(returnTo = '/'): string {
  return `/api/auth/bhd/start?returnTo=${encodeURIComponent(safeReturnPath(returnTo))}`;
}

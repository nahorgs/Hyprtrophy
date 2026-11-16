export type AppleRevocationConfig = { clientId?: string; clientSecret?: string };

function appleSubject(idToken: string, clientId: string, now: number) {
  const parts = idToken.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) throw new Error('Invalid Apple identity token');
  const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parts[1].length / 4) * 4, '=');
  const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload), value => value.charCodeAt(0)))) as Record<string, unknown>;
  if (claims.iss !== 'https://appleid.apple.com' || claims.aud !== clientId || typeof claims.sub !== 'string' ||
      claims.sub.length < 3 || claims.sub.length > 255 || typeof claims.exp !== 'number' || claims.exp <= now / 1000)
    throw new Error('Invalid Apple identity claims');
  return claims.sub;
}

export async function exchangeAndRevokeApple(config: AppleRevocationConfig, expectedSubject: string,
    authorizationCode: string, fetcher: typeof fetch = fetch, now = Date.now()) {
  const { clientId, clientSecret } = config;
  if (!clientId || !clientSecret || clientId.length > 255 || clientSecret.length > 8192 ||
      !/^[A-Za-z0-9._-]+$/.test(clientId) || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(clientSecret))
    throw new Error('Apple deletion is not configured');
  const tokenResponse = await fetcher('https://appleid.apple.com/auth/token', {
    method: 'POST', redirect: 'error', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret,
      code: authorizationCode, grant_type: 'authorization_code' }),
  });
  if (!tokenResponse.ok) throw new Error('Apple authorization exchange failed');
  const token = await tokenResponse.json() as { id_token?: unknown; refresh_token?: unknown };
  if (typeof token.id_token !== 'string' || token.id_token.length > 16384 ||
      typeof token.refresh_token !== 'string' || token.refresh_token.length < 16 || token.refresh_token.length > 4096 ||
      appleSubject(token.id_token, clientId, now) !== expectedSubject) throw new Error('Apple account mismatch');
  const revokeResponse = await fetcher('https://appleid.apple.com/auth/revoke', {
    method: 'POST', redirect: 'error', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret,
      token: token.refresh_token, token_type_hint: 'refresh_token' }),
  });
  if (!revokeResponse.ok) throw new Error('Apple revocation failed');
}

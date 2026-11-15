type AccountUser = {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  app_metadata?: { providers?: string[] };
  identities?: { provider: string }[];
};

export type DeletionPorts = {
  getUser(token: string): Promise<AccountUser | null>;
  verifyPassword(email: string, password: string): Promise<string | null>;
  deleteUser(id: string): Promise<void>;
};

const headers = { 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };
const reply = (status: number, code: string) => new Response(JSON.stringify({ code }), { status, headers });
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

async function boundedBody(request: Request): Promise<unknown> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let raw = '';
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512) throw new Error('Request too large');
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    return JSON.parse(raw);
  } finally { reader.releaseLock(); }
}

/** Only email accounts can use this endpoint until Apple revocation is implemented. */
export async function handleDeleteAccount(request: Request, ports: DeletionPorts): Promise<Response> {
  if (request.method !== 'POST') return reply(405, 'method_not_allowed');
  const authorization = request.headers.get('authorization') ?? '';
  const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(authorization);
  if (!match || match[1].length > 16384) return reply(401, 'unauthorized');
  let body: unknown;
  try { body = await boundedBody(request); } catch { return reply(400, 'invalid_request'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, 'invalid_request');
  const fields = body as Record<string, unknown>;
  if (Object.keys(fields).length !== 2 || fields.confirmation !== 'DELETE' ||
      typeof fields.password !== 'string' || fields.password.length < 8 || fields.password.length > 128)
    return reply(400, 'invalid_request');
  try {
    // getUser asks Auth, not a locally decoded JWT, so deleted users cannot act here.
    const user = await ports.getUser(match[1]);
    if (!user || !uuid.test(user.id)) return reply(401, 'unauthorized');
    const providers = user.app_metadata?.providers;
    if (!Array.isArray(providers) || providers.length !== 1 || providers[0] !== 'email' ||
        !user.identities?.length || user.identities.some(identity => identity.provider !== 'email') ||
        !user.email_confirmed_at || !user.email)
      return reply(409, 'provider_not_ready');
    const reauthenticatedId = await ports.verifyPassword(user.email, fields.password);
    if (reauthenticatedId !== user.id) return reply(401, 'reauthentication_failed');
    await ports.deleteUser(user.id);
    return reply(200, 'account_deleted');
  } catch {
    // A failed deletion must leave the account intact and never leak auth/server details.
    return reply(503, 'deletion_unavailable');
  }
}

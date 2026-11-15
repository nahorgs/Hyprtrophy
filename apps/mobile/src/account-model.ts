export type AccountConfig = { url: string; publishableKey: string };
export type AccountUser = { id: string; email?: string };
export type SavedSignIn = { version: 1; userId: string; appleUserId: string; refreshToken: string } |
  { version: 2; userId: string; provider: 'email'; refreshToken: string };
export type VerifiedSignIn = { user: AccountUser; appleUserId?: string; refreshToken: string; expiresAt: number };
export type AccountState = {
  phase: 'unavailable' | 'checking' | 'signed-out' | 'signing-in' | 'check-email' | 'sending-reset' | 'reset-email-sent' | 'resetting-password' | 'signed-in' | 'signing-out' | 'deleting-account' | 'offline' | 'problem';
  reason?: 'setup' | 'platform'; provider?: 'apple' | 'email'; user?: AccountUser; expiresAt?: number; message?: string; error?: boolean;
};

export class AccountFailure extends Error {
  constructor(public readonly kind: 'cancelled' | 'expired' | 'invalid' | 'network' | 'storage') {
    super('Account operation could not complete');
  }
}

export function accountConfig(enabled: unknown, url: unknown, key: unknown): AccountConfig | null {
  if (enabled !== 'true' || typeof url !== 'string' || typeof key !== 'string' ||
      !/^sb_publishable_[A-Za-z0-9_-]{16,256}$/.test(key)) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(parsed.hostname) ||
        parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash || parsed.pathname !== '/') return null;
    return { url: parsed.origin, publishableKey: key };
  } catch { return null; }
}

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export function validAppleUser(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9._-]{1,256}$/.test(value);
}
function validRefresh(value: unknown): value is string {
  return typeof value === 'string' && /^[\x21-\x7e]{16,1024}$/.test(value);
}
export function parseSavedSignIn(raw: string): SavedSignIn {
  if (typeof raw !== 'string' || raw.length > 1800) throw new AccountFailure('invalid');
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new AccountFailure('invalid');
  const row = value as Record<string, unknown>;
  if (Object.keys(row).length !== 4 || typeof row.userId !== 'string' || !uuid.test(row.userId) ||
      !validRefresh(row.refreshToken) || !(row.version === 1 && validAppleUser(row.appleUserId) ||
        row.version === 2 && row.provider === 'email')) throw new AccountFailure('invalid');
  return row as SavedSignIn;
}
export function savedSignIn(result: VerifiedSignIn, expectedAppleUser: string | undefined, expectedUser?: string): string {
  if (!result?.user || typeof result.user.id !== 'string' || !uuid.test(result.user.id) ||
      (expectedAppleUser ? result.appleUserId !== expectedAppleUser : result.appleUserId !== undefined) || (expectedUser && result.user.id !== expectedUser) ||
      !Number.isFinite(result.expiresAt) || result.expiresAt <= Date.now() / 1000 ||
      (result.user.email !== undefined && (typeof result.user.email !== 'string' || result.user.email.length > 320 || /[\u0000-\u001f\u007f]/.test(result.user.email)))) {
    throw new AccountFailure('invalid');
  }
  const raw = JSON.stringify(expectedAppleUser
    ? { version: 1, userId: result.user.id, appleUserId: result.appleUserId, refreshToken: result.refreshToken }
    : { version: 2, userId: result.user.id, provider: 'email', refreshToken: result.refreshToken });
  parseSavedSignIn(raw);
  return raw;
}

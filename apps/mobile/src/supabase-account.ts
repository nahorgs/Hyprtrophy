import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { AccountFailure, type AccountConfig, type VerifiedSignIn } from './account-model';
import type { AccountPorts } from './account-service';

function failure(error: unknown): AccountFailure {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  const name = error && typeof error === 'object' && 'name' in error ? error.name : undefined;
  if (code === '42501') return new AccountFailure('invalid');
  return new AccountFailure(name === 'AuthSessionMissingError' || (typeof code === 'string' && [
    'refresh_token_not_found', 'refresh_token_already_used', 'session_not_found', 'user_not_found', 'user_banned', 'bad_jwt',
  ].includes(code)) ? 'expired' : 'network');
}

/** Supabase Auth verifies Apple JWTs; RLS confines the account row to that identity. */
export function createSupabaseBackend(config: AccountConfig): AccountPorts['backend'] {
  let client: SupabaseClient | undefined;
  const getClient = () => client ??= createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, debug: false },
    global: { fetch: async (input, init) => {
      const address = typeof input === 'string' ? input : 'url' in input ? input.url : input.toString();
      if (new URL(address).origin !== config.url) throw new AccountFailure('invalid');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(input, { ...init, signal: controller.signal, redirect: 'error' });
        if (response.url && new URL(response.url).origin !== config.url) throw new AccountFailure('invalid');
        return response;
      } finally { clearTimeout(timeout); }
    } },
  });
  async function verified(session: Session | null, expected?: 'apple' | 'email'): Promise<VerifiedSignIn> {
    if (!session) throw new AccountFailure('invalid');
    // getSession/local decoding cannot establish a server-verified identity.
    const { data, error } = await getClient().auth.getUser(session.access_token);
    if (error) throw failure(error);
    const user = data.user;
    const subject: unknown = user?.identities?.find(identity => identity.provider === 'apple')?.identity_data?.sub;
    const provider = expected ?? (typeof subject === 'string' ? 'apple' : 'email');
    if (!user || user.id !== session.user.id || provider === 'apple' && typeof subject !== 'string' ||
        provider === 'email' && (!user.email_confirmed_at || !user.identities?.some(identity => identity.provider === 'email'))) throw new AccountFailure('invalid');
    // The account is not ready until its own database row can be read back.
    // Ignoring a duplicate makes retries safe without granting client update access.
    const { error: insertError } = await getClient().from('account_profiles')
      .upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true });
    if (insertError) throw failure(insertError);
    const { data: profile, error: readError } = await getClient().from('account_profiles')
      .select('user_id').eq('user_id', user.id).single();
    if (readError) throw failure(readError);
    if (!profile || profile.user_id !== user.id) throw new AccountFailure('invalid');
    return { user: { id: user.id, email: typeof user.email === 'string' ? user.email : undefined },
      appleUserId: provider === 'apple' ? subject as string : undefined,
      refreshToken: session.refresh_token, expiresAt: session.expires_at ?? 0 };
  }
  return {
    async signIn(token, nonce) {
      const { data, error } = await getClient().auth.signInWithIdToken({ provider: 'apple', token, nonce });
      if (error) throw failure(error);
      return verified(data.session, 'apple');
    },
    async signUpEmail(email, password) {
      const { data, error } = await getClient().auth.signUp({ email, password });
      if (error) throw failure(error);
      // A live session here means project email confirmation is disabled.
      if (!data.user || data.session) {
        if (data.session) await getClient().auth.signOut({ scope: 'local' });
        throw new AccountFailure('invalid');
      }
    },
    async signInEmail(email, password) {
      const { data, error } = await getClient().auth.signInWithPassword({ email, password });
      if (error) throw failure(error);
      return verified(data.session, 'email');
    },
    async requestPasswordReset(email) {
      const { error } = await getClient().auth.resetPasswordForEmail(email);
      if (error) throw failure(error);
    },
    async completePasswordReset(email, code, password) {
      try {
        const { data, error } = await getClient().auth.verifyOtp({ email, token: code, type: 'recovery' });
        if (error) throw failure(error);
        const session = data.session;
        if (!session) throw new AccountFailure('invalid');
        const { data: checked, error: userError } = await getClient().auth.getUser(session.access_token);
        if (userError) throw failure(userError);
        const user = checked.user;
        if (!user || user.id !== session.user.id || user.email?.toLowerCase() !== email ||
            !user.email_confirmed_at || !user.identities?.some(identity => identity.provider === 'email')) throw new AccountFailure('invalid');
        const { error: updateError } = await getClient().auth.updateUser({ password });
        if (updateError) throw failure(updateError);
      } finally {
        try { await getClient().auth.signOut({ scope: 'local' }); } catch { /* Never retain a recovery session. */ }
        resetClient();
      }
    },
    async refresh(refreshToken, provider) {
      const { data, error } = await getClient().auth.refreshSession({ refresh_token: refreshToken });
      if (error) throw failure(error);
      return verified(data.session, provider);
    },
    async signOut() {
      if (!client) return;
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw failure(error);
    },
    async deleteAccount(password) {
      // The Edge Function derives the target user from its server-verified bearer token.
      const { data, error } = await getClient().functions.invoke('delete-account', {
        body: { confirmation: 'DELETE', password },
      });
      if (error || data?.code !== 'account_deleted') throw new AccountFailure('network');
    },
    reset: resetClient,
  };
  function resetClient() { void client?.auth.stopAutoRefresh().catch(() => {}); client = undefined; }
}

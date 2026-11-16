import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
import { exchangeAndRevokeApple } from './apple.ts';
import { handleDeleteAccount } from './handler.ts';

const url = Deno.env.get('SUPABASE_URL');
const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const appleClientId = Deno.env.get('APPLE_CLIENT_ID');
const appleClientSecret = Deno.env.get('APPLE_CLIENT_SECRET');

Deno.serve(async request => {
  if (!url || !anonKey || !serviceKey) return Response.json({ code: 'deletion_unavailable' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return handleDeleteAccount(request, {
    async getUser(token) {
      const { data, error } = await admin.auth.getUser(token);
      if (error) return null;
      return data.user;
    },
    async verifyPassword(email, password) {
      const publicClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await publicClient.auth.signInWithPassword({ email, password });
      if (error || !data.session) return null;
      const { data: checked, error: checkError } = await publicClient.auth.getUser(data.session.access_token);
      return checkError ? null : checked.user?.id ?? null;
    },
    revokeApple: (subject, authorizationCode) => exchangeAndRevokeApple({
      clientId: appleClientId, clientSecret: appleClientSecret,
    }, subject, authorizationCode),
    async deleteUser(id) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw error;
    },
  });
});

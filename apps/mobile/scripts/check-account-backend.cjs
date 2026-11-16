// Run the actual Supabase SDK and app adapter against a synthetic HTTP service.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const sdk = require('@supabase/supabase-js');

const userId = '11111111-1111-4111-8111-111111111111';
const appleId = '001.synthetic-apple-user';
const user = { id: userId, aud: 'authenticated', role: 'authenticated', email: 'test@example.test',
  app_metadata: { provider: 'apple', providers: ['apple'] }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
  identities: [{ id: appleId, identity_id: '22222222-2222-4222-8222-222222222222', user_id: userId,
    provider: 'apple', identity_data: { sub: appleId } }] };
const emailUser = { ...user, email_confirmed_at: '2026-01-01T00:01:00Z',
  app_metadata: { provider: 'email', providers: ['email'] },
  identities: [{ id: userId, identity_id: userId, user_id: userId, provider: 'email', identity_data: { sub: userId } }] };
const config = { url: 'https://abcdefghijklmnopqrst.supabase.co', publishableKey: 'sb_publishable_' + 'a'.repeat(32) };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: userId, exp: Math.floor(Date.now() / 1000) + 3600 }) + '.synthetic';
let mode = 'valid';
const calls = [];
const profiles = new Map();
async function fakeFetch(input, init) {
  const url = new URL(String(input));
  assert.equal(url.origin, config.url, 'Credentials only reach the configured origin');
  assert.equal(init.redirect, 'error', 'Credential-bearing requests must not follow redirects');
  const headers = new Headers(init.headers);
  calls.push({ path: url.pathname, method: init.method, grant: url.searchParams.get('grant_type'), body: init.body ? JSON.parse(init.body) : null });
  if (mode === 'offline') throw new Error('Synthetic network failure');
  if (url.pathname === '/functions/v1/delete-account') {
    assert.equal(headers.get('authorization'), 'Bearer ' + jwt);
    assert.deepEqual(JSON.parse(init.body), mode === 'delete-error'
      ? { confirmation: 'DELETE', provider: 'apple', authorizationCode: 'apple-authorization-code' }
      : { confirmation: 'DELETE', provider: 'email', password: 'secure-password' });
    return Response.json({ code: mode === 'delete-error' ? 'deletion_unavailable' : 'account_deleted' },
      { status: mode === 'delete-error' ? 503 : 200 });
  }
  if (mode === 'expired') return Response.json({ code: 'refresh_token_not_found', message: 'SENSITIVE ERROR MUST NOT REACH UI' }, { status: 400, headers: { 'X-Supabase-Api-Version': '2024-01-01' } });
  if (url.pathname.endsWith('/recover')) return Response.json({});
  if (url.pathname.endsWith('/verify')) {
    assert.equal(init.method, 'POST');
    assert.equal(JSON.parse(init.body).type, 'recovery');
    return Response.json({ access_token: jwt, token_type: 'bearer', expires_in: 3600,
      refresh_token: 'r'.repeat(48), user: emailUser });
  }
  if (url.pathname.endsWith('/signup')) return Response.json(mode === 'confirmation-off'
    ? { access_token: jwt, token_type: 'bearer', expires_in: 3600, refresh_token: 'r'.repeat(48), user: emailUser }
    : { user: emailUser, session: null });
  if (url.pathname.endsWith('/token')) return Response.json({ access_token: jwt, token_type: 'bearer', expires_in: 3600,
    refresh_token: 'r'.repeat(48), user: mode === 'email' ? emailUser : user });
  if (url.pathname.endsWith('/user')) {
    assert.equal(new Headers(init.headers).get('authorization'), 'Bearer ' + jwt);
    if (init.method === 'PUT') {
      assert.equal(JSON.parse(init.body).password, 'new-secure-password');
      if (mode === 'reset-update-error') return Response.json({ code: 'weak_password', message: 'SECRET SERVER DETAIL' }, { status: 422 });
      return Response.json(emailUser);
    }
    if (mode === 'reject-user') return Response.json({ code: 'bad_jwt', message: 'Unverified' }, { status: 401, headers: { 'X-Supabase-Api-Version': '2024-01-01' } });
    if (mode === 'wrong-user') return Response.json({ ...user, id: '33333333-3333-4333-8333-333333333333' });
    if (mode === 'no-apple') return Response.json({ ...user, identities: [] });
    if (mode === 'no-email') return Response.json({ ...user, email: null });
    if (['email', 'email-unconfirmed', 'reset', 'reset-unconfirmed', 'reset-wrong-email', 'reset-update-error'].includes(mode))
      return Response.json(mode === 'email-unconfirmed' || mode === 'reset-unconfirmed'
        ? { ...emailUser, email_confirmed_at: null } : mode === 'reset-wrong-email'
          ? { ...emailUser, email: 'different@example.test' } : emailUser);
    return Response.json(user);
  }
  if (url.pathname.endsWith('/logout')) return new Response(null, { status: 204 });
  if (url.pathname === '/rest/v1/account_profiles') {
    assert.equal(headers.get('authorization'), 'Bearer ' + jwt, 'Profile requests use the verified session');
    if (init.method === 'POST') {
      assert.equal(headers.get('prefer')?.includes('resolution=ignore-duplicates'), true, 'A retry cannot overwrite an existing row');
      if (mode === 'profile-write-error') return Response.json({ code: '42501', message: 'Denied' }, { status: 403 });
      const row = JSON.parse(init.body);
      assert.equal(row.user_id, userId);
      if (!profiles.has(row.user_id)) profiles.set(row.user_id, { user_id: row.user_id });
      return new Response(null, { status: 201 });
    }
    assert.equal(init.method, 'GET');
    assert.equal(url.searchParams.get('user_id'), 'eq.' + userId);
    if (mode === 'profile-read-error') return Response.json({ code: '42501', message: 'Denied' }, { status: 403 });
    if (mode === 'profile-mismatch') return Response.json({ user_id: '33333333-3333-4333-8333-333333333333' });
    return Response.json(profiles.get(userId) ?? null);
  }
  throw new Error('Unexpected endpoint');
}
function load(name, imports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', name + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, URL, AbortController, setTimeout, clearTimeout, fetch: fakeFetch,
    require: name => { if (!(name in imports)) throw new Error('Unexpected import'); return imports[name]; } });
  return module.exports;
}
async function main() {
  const model = load('account-model', {});
  const { createSupabaseBackend } = load('supabase-account', { '@supabase/supabase-js': sdk, './account-model': model });
  const backend = createSupabaseBackend(config);
  assert.equal(calls.length, 0, 'Constructing the adapter never starts a network request');
  const signedIn = await backend.signIn('synthetic.apple.jwt', 'raw-nonce');
  assert.equal(signedIn.user.id, userId); assert.equal(signedIn.appleUserId, appleId);
  assert.equal(profiles.get(userId).user_id, userId, 'Sign-in creates an account row');
  assert.equal(calls[0].grant, 'id_token');
  assert.equal(calls[0].body.provider, 'apple'); assert.equal(calls[0].body.nonce, 'raw-nonce');
  assert.equal(calls[1].path, '/auth/v1/user', 'A server getUser request is required before trusting identity');
  await backend.refresh('old-refresh-token');
  assert.ok(calls.some(call => call.grant === 'refresh_token' && call.body.refresh_token === 'old-refresh-token'));
  assert.equal(profiles.size, 1, 'Restore reuses the same account row');
  await backend.signOut(); backend.reset();

  mode = 'email';
  profiles.clear();
  await backend.signUpEmail('test@example.test', 'secure-password');
  assert.equal(profiles.size, 0, 'Unconfirmed signup does not create an account row');
  const emailSignIn = await backend.signInEmail('test@example.test', 'secure-password');
  assert.equal(emailSignIn.user.id, userId);
  assert.equal(emailSignIn.appleUserId, undefined);
  assert.equal(profiles.get(userId).user_id, userId);
  assert.ok(calls.some(call => call.grant === 'password' && call.body.email === 'test@example.test'));
  await backend.deleteAccount({ provider: 'email', password: 'secure-password' });
  mode = 'delete-error';
  await assert.rejects(() => backend.deleteAccount({ provider: 'apple', authorizationCode: 'apple-authorization-code' }), error => error.kind === 'network');
  mode = 'email';
  assert.equal((await backend.refresh('old-refresh-token', 'email')).appleUserId, undefined);
  backend.reset();
  mode = 'email-unconfirmed';
  await assert.rejects(() => backend.signInEmail('test@example.test', 'secure-password'), error => error.kind === 'invalid');
  backend.reset();
  mode = 'confirmation-off';
  await assert.rejects(() => backend.signUpEmail('test@example.test', 'secure-password'), error => error.kind === 'invalid');
  backend.reset();
  mode = 'valid';

  for (const recoveryMode of ['reset', 'reset-unconfirmed', 'reset-wrong-email', 'reset-update-error']) {
    mode = recoveryMode;
    const before = calls.length;
    await backend.requestPasswordReset('test@example.test');
    assert.ok(calls.slice(before).some(call => call.path === '/auth/v1/recover'));
    if (recoveryMode === 'reset') {
      await backend.completePasswordReset('test@example.test', '123456', 'new-secure-password');
      assert.ok(calls.slice(before).some(call => call.path === '/auth/v1/user' && call.method === 'PUT'));
    } else {
      await assert.rejects(() => backend.completePasswordReset('test@example.test', '123456', 'new-secure-password'),
        error => error instanceof model.AccountFailure && !error.message.includes('SECRET SERVER DETAIL'));
      if (recoveryMode !== 'reset-update-error')
        assert.equal(calls.slice(before).some(call => call.path === '/auth/v1/user' && call.method === 'PUT'), false);
    }
    assert.ok(calls.slice(before).some(call => call.path === '/auth/v1/logout'), 'Recovery session is discarded');
    backend.reset();
  }
  mode = 'valid';

  for (const bad of ['reject-user', 'wrong-user', 'no-apple']) {
    mode = bad;
    await assert.rejects(() => backend.signIn('synthetic.apple.jwt', 'nonce'), 'Unverified or mismatched server identity must be rejected');
    backend.reset();
  }
  mode = 'no-email';
  assert.equal((await backend.signIn('synthetic.apple.jwt', 'nonce')).user.email, undefined);
  backend.reset();
  for (const bad of ['profile-write-error', 'profile-read-error', 'profile-mismatch']) {
    mode = bad;
    await assert.rejects(() => backend.signIn('synthetic.apple.jwt', 'nonce'), error =>
      error.kind === 'invalid', 'Account cannot claim success without a retrievable own row');
    backend.reset();
  }
  mode = 'expired';
  await assert.rejects(() => backend.refresh('old-refresh-token'), error => error.kind === 'expired' && !error.message.includes('SENSITIVE'));
  backend.reset();
  mode = 'offline';
  await assert.rejects(() => backend.signIn('synthetic.apple.jwt', 'nonce'), error => error.kind === 'network');
  backend.reset();
  assert.ok(calls.every(call => /^\/(auth\/v1\/(signup|token|user|logout|recover|verify)|rest\/v1\/account_profiles|functions\/v1\/delete-account)$/.test(call.path)), 'No workout data is sent');
  console.log('Supabase adapter + real SDK: Apple/email identity, account rows, recovery and failure handling passed (synthetic HTTP only).');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

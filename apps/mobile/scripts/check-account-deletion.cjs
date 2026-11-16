const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const file = path.resolve(__dirname, '../../../supabase/functions/delete-account/handler.ts');
const source = fs.readFileSync(file, 'utf8');
const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const moduleBox = { exports: {} };
vm.runInNewContext(output, { module: moduleBox, exports: moduleBox.exports, Request, Response, TextDecoder, JSON, Object, Array, Error }, { filename: file });
const { handleDeleteAccount } = moduleBox.exports;
const appleFile = path.resolve(__dirname, '../../../supabase/functions/delete-account/apple.ts');
const appleOutput = ts.transpileModule(fs.readFileSync(appleFile, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const appleBox = { exports: {} };
vm.runInNewContext(appleOutput, { module: appleBox, exports: appleBox.exports, TextDecoder, Uint8Array, URLSearchParams,
  Response, JSON, Date, Error, atob }, { filename: appleFile });
const { exchangeAndRevokeApple } = appleBox.exports;
const id = '11111111-1111-4111-8111-111111111111';
const token = 'header.payload.signature';
const user = { id, email: 'owner@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
  app_metadata: { providers: ['email'] }, identities: [{ provider: 'email' }] };
const request = (body, authorization = `Bearer ${token}`) => new Request('https://example.test/delete-account', {
  method: 'POST', headers: { authorization }, body: typeof body === 'string' ? body : JSON.stringify(body),
});
const sampleSecret = 'correct-password';
const payload = { confirmation: 'DELETE', provider: 'email', password: sampleSecret };

async function run() {
  let deletes = [];
  let checks = 0;
  const ports = {
    getUser: async received => { checks++; assert.equal(received, token); return user; },
    verifyPassword: async (email, password) => { assert.equal(email, user.email); return password === payload.password ? id : null; },
    revokeApple: async () => { throw Error('Apple revocation should not run for email'); },
    deleteUser: async received => { deletes.push(received); },
  };
  let response = await handleDeleteAccount(request(payload), ports);
  assert.equal(response.status, 200);
  assert.deepEqual(deletes, [id]);
  assert.equal(response.headers.get('cache-control'), 'no-store');

  for (const bad of [
    { ...payload, userId: id }, { ...payload, confirmation: 'delete' }, { ...payload, provider: 'apple' },
    { ...payload, password: 'short' }, '{invalid-json', 'x'.repeat(513),
  ]) {
    response = await handleDeleteAccount(request(bad), ports);
    assert.equal(response.status, 400);
  }
  assert.equal(deletes.length, 1);
  response = await handleDeleteAccount(request(payload, 'Bearer wrong'), ports);
  assert.equal(response.status, 401);
  assert.equal(checks, 1, 'Malformed credentials cannot reach Auth');

  for (const restricted of [
    { ...user, app_metadata: { providers: ['email', 'apple'] } },
    { ...user, identities: [{ provider: 'email' }, { provider: 'apple' }] },
    { ...user, email_confirmed_at: null },
    { ...user, app_metadata: {} },
  ]) {
    response = await handleDeleteAccount(request(payload), { ...ports, getUser: async () => restricted });
    assert.equal(response.status, 409, 'Unready providers fail closed');
  }
  response = await handleDeleteAccount(request(payload), { ...ports, getUser: async () => null });
  assert.equal(response.status, 401);
  response = await handleDeleteAccount(request({ ...payload, password: 'wrong-password' }), ports);
  assert.equal(response.status, 401);
  assert.equal(deletes.length, 1, 'No denied request may delete an account');

  const appleCode = 'apple-authorization-code';
  const appleSubject = '001.synthetic-apple-user';
  const appleUser = { id, app_metadata: { providers: ['apple'] },
    identities: [{ provider: 'apple', identity_data: { sub: appleSubject } }] };
  let revoked = [];
  response = await handleDeleteAccount(request({ confirmation: 'DELETE', provider: 'apple', authorizationCode: appleCode }), {
    ...ports, getUser: async () => appleUser,
    revokeApple: async (subject, code) => { revoked.push([subject, code]); },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(revoked, [[appleSubject, appleCode]]);
  assert.equal(deletes.length, 2, 'Apple deletion follows successful revocation');
  response = await handleDeleteAccount(request({ confirmation: 'DELETE', provider: 'apple', authorizationCode: appleCode }), {
    ...ports, getUser: async () => appleUser, revokeApple: async () => { throw Error('Synthetic Apple outage'); },
  });
  assert.equal(response.status, 503);
  assert.equal(deletes.length, 2, 'Failed Apple revocation preserves the account');

  response = await handleDeleteAccount(request(payload), { ...ports, deleteUser: async () => { throw Error('SECRET SERVER DETAIL'); } });
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes('SECRET'), false);
  assert.equal(deletes.length, 2);

  const clientId = 'com.nahorgs.hypertrophyiq';
  const clientSecret = 'header.payload.signature';
  const now = Date.parse('2026-11-15T12:00:00Z');
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const appleIdToken = encode({ alg: 'ES256', kid: 'synthetic' }) + '.' + encode({ iss: 'https://appleid.apple.com',
    aud: clientId, sub: appleSubject, exp: now / 1000 + 300 }) + '.signature';
  let appleRequests = [];
  const appleFetch = async (url, init) => {
    appleRequests.push({ url, init });
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers['content-type'], 'application/x-www-form-urlencoded');
    if (url.endsWith('/auth/token')) return Response.json({ id_token: appleIdToken, refresh_token: 'r'.repeat(48) });
    if (url.endsWith('/auth/revoke')) return new Response(null, { status: 200 });
    throw Error('Unexpected Apple endpoint');
  };
  await exchangeAndRevokeApple({ clientId, clientSecret }, appleSubject, appleCode, appleFetch, now);
  assert.deepEqual(appleRequests.map(call => call.url), ['https://appleid.apple.com/auth/token', 'https://appleid.apple.com/auth/revoke']);
  assert.equal(appleRequests[0].init.body.get('code'), appleCode);
  assert.equal(appleRequests[1].init.body.get('token_type_hint'), 'refresh_token');
  appleRequests = [];
  await assert.rejects(() => exchangeAndRevokeApple({ clientId, clientSecret }, 'different-subject', appleCode, appleFetch, now));
  assert.equal(appleRequests.length, 1, 'A subject mismatch cannot reach Apple revocation');
  appleRequests = [];
  await assert.rejects(() => exchangeAndRevokeApple({ clientId }, appleSubject, appleCode, appleFetch, now));
  assert.equal(appleRequests.length, 0, 'Missing server credentials fail before any request');
  console.log('Account deletion boundary: email and Apple reauthentication, revocation ordering and denial cases passed');
}
run().catch(error => { console.error(error); process.exitCode = 1; });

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
const id = '11111111-1111-4111-8111-111111111111';
const token = 'header.payload.signature';
const user = { id, email: 'owner@example.test', email_confirmed_at: '2026-01-01T00:00:00Z',
  app_metadata: { providers: ['email'] }, identities: [{ provider: 'email' }] };
const request = (body, authorization = `Bearer ${token}`) => new Request('https://example.test/delete-account', {
  method: 'POST', headers: { authorization }, body: typeof body === 'string' ? body : JSON.stringify(body),
});
const sampleSecret = 'correct-password';
const payload = { confirmation: 'DELETE', password: sampleSecret };

async function run() {
  let deletes = [];
  let checks = 0;
  const ports = {
    getUser: async received => { checks++; assert.equal(received, token); return user; },
    verifyPassword: async (email, password) => { assert.equal(email, user.email); return password === payload.password ? id : null; },
    deleteUser: async received => { deletes.push(received); },
  };
  let response = await handleDeleteAccount(request(payload), ports);
  assert.equal(response.status, 200);
  assert.deepEqual(deletes, [id]);
  assert.equal(response.headers.get('cache-control'), 'no-store');

  for (const bad of [
    { ...payload, userId: id }, { ...payload, confirmation: 'delete' },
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

  response = await handleDeleteAccount(request(payload), { ...ports, deleteUser: async () => { throw Error('SECRET SERVER DETAIL'); } });
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes('SECRET'), false);
  assert.equal(deletes.length, 1);
  console.log('Account deletion boundary: 14 cases passed');
}
run().catch(error => { console.error(error); process.exitCode = 1; });

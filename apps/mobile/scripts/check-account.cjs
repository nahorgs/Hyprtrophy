// Synthetic protocol/lifecycle mechanics only; no Apple, Supabase or device credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { createHash } = require('node:crypto');

function loader(overrides = {}, globals = {}) {
  const cache = new Map();
  function load(name) {
    if (name in overrides) return overrides[name];
    if (cache.has(name)) return cache.get(name).exports;
    const module = { exports: {} }; cache.set(name, module);
    const file = path.join(__dirname, '../src', name.replace(/^\.\//, '') + '.ts');
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInNewContext(code, { module, exports: module.exports, require: load, URL, Date, ...globals });
    return module.exports;
  }
  return load;
}
const load = loader();
const model = load('./account-model');
const { AccountFailure, accountConfig, parseSavedSignIn, savedSignIn } = model;
const { AccountService } = load('./account-service');
const userId = '11111111-1111-4111-8111-111111111111';
const otherId = '22222222-2222-4222-8222-222222222222';
const appleId = '001.synthetic-apple-user';
const result = () => ({ user: { id: userId, email: 'test@example.test' }, appleUserId: appleId,
  refreshToken: 'r'.repeat(48), expiresAt: Date.now() / 1000 + 3600 });
const config = { url: 'https://abcdefghijklmnopqrst.supabase.co', key: 'sb_publishable_' + 'a'.repeat(32) };
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture(initial = null) {
  let stored = initial;
  let onRevoke;
  const calls = { apple: 0, signIn: 0, emailCreate: 0, emailSignIn: 0, resetRequest: 0, resetComplete: 0, delete: 0, deviceErase: 0, refresh: 0, remove: 0, write: 0, reset: 0 };
  const control = { readError: false, writeError: false, removeError: false, available: true, revoked: false,
    nativeError: null, serverError: null, deviceError: null, badState: false, token: 'e30.e30.synthetic',
    authorizationCode: 'apple-authorization-code', verified: result(), pause: null };
  let challenge;
  const ports = {
    storage: {
      async read() { if (control.readError) throw new Error('Storage failure'); return stored; },
      async write(raw) { calls.write++; if (control.writeError) throw new Error('Storage failure'); stored = raw; },
      async remove() { calls.remove++; if (control.removeError) throw new Error('Storage failure'); stored = null; },
    },
    deviceData: { async erase() { calls.deviceErase++; if (control.deviceError) throw control.deviceError; } },
    apple: {
      async available() { return control.available; },
      async challenge() { challenge = { nonce: 'a'.repeat(64), hash: 'b'.repeat(64), state: 'state_' + 'c'.repeat(32) }; return challenge; },
      async signIn(options) {
        calls.apple++;
        assert.equal(options.nonce, challenge.hash);
        if (control.pause) await control.pause;
        if (control.nativeError) throw control.nativeError;
        return { user: appleId, identityToken: control.token, authorizationCode: control.authorizationCode,
          state: control.badState ? 'replayed-state' : options.state };
      },
      async credentialState() { return control.revoked ? 'revoked' : 'authorized'; },
      watchRevoke(listener) { onRevoke = listener; return () => { onRevoke = undefined; }; },
    },
    backend: {
      async signIn(token, nonce) { calls.signIn++; assert.equal(nonce, challenge.nonce); if (control.serverError) throw control.serverError; return control.verified; },
      async signUpEmail(email, password) { calls.emailCreate++; assert.equal(email, 'test@example.test'); assert.equal(password, 'secure-password'); if (control.serverError) throw control.serverError; },
      async signInEmail(email, password) { calls.emailSignIn++; assert.equal(email, 'test@example.test'); assert.equal(password, 'secure-password'); if (control.serverError) throw control.serverError; return { ...control.verified, appleUserId: undefined }; },
      async requestPasswordReset(email) { calls.resetRequest++; assert.equal(email, 'test@example.test'); if (control.serverError) throw control.serverError; },
      async completePasswordReset(email, code, password) { calls.resetComplete++; assert.equal(email, 'test@example.test'); assert.equal(code, '123456'); assert.equal(password, 'secure-password'); if (control.serverError) throw control.serverError; },
      async deleteAccount(proof) {
        calls.delete++;
        if (proof.provider === 'email') assert.equal(proof.password, 'secure-password');
        else assert.equal(proof.authorizationCode, 'apple-authorization-code');
        if (control.serverError) throw control.serverError;
      },
      async refresh() { calls.refresh++; if (control.serverError) throw control.serverError; return control.verified; },
      async signOut() { if (control.serverError) throw control.serverError; },
      reset() { calls.reset++; },
    },
  };
  const service = new AccountService(ports);
  service.subscribe(() => {
    const publicState = JSON.stringify(service.getSnapshot());
    assert.ok(!publicState.includes('r'.repeat(48)) && !publicState.includes('e30.e30.synthetic'), 'Tokens must not enter UI state');
  });
  return { service, ports, control, calls, stored: () => stored, revoke: () => onRevoke?.() };
}

async function main() {
  assert.ok(accountConfig('true', config.url, config.key));
  for (const url of ['http://abcdefghijklmnopqrst.supabase.co', 'https://evil.example', config.url + '/other', config.url + '?token=x',
    'https://user:password@abcdefghijklmnopqrst.supabase.co', config.url + '#fragment', 'javascript:alert(1)', 'https://evil.supabase.co.attacker.example'])
    assert.equal(accountConfig('true', url, config.key), null);
  for (const enabled of [undefined, false, 'false', 'TRUE']) assert.equal(accountConfig(enabled, config.url, config.key), null);
  for (const key of ['', 'sb_secret_' + 'a'.repeat(32), 'legacy-jwt', null]) assert.equal(accountConfig('true', config.url, key), null);
  const original = savedSignIn(result(), appleId);
  assert.equal(parseSavedSignIn(original).userId, userId);
  assert.ok(original.length < 1800 && !original.includes('email') && !original.includes('identityToken'));
  for (const raw of ['{', 'null', '[]', '{}', JSON.stringify({ ...JSON.parse(original), unexpected: true }),
    JSON.stringify({ ...JSON.parse(original), version: 2 }), JSON.stringify({ ...JSON.parse(original), refreshToken: 'short' }), 'x'.repeat(1801)])
    assert.throws(() => parseSavedSignIn(raw));
  assert.throws(() => savedSignIn({ ...result(), expiresAt: 0 }, appleId));
  assert.throws(() => savedSignIn(result(), 'different-apple-user'));
  const emailResult = { ...result(), appleUserId: undefined };
  const savedEmail = savedSignIn(emailResult, undefined);
  assert.equal(parseSavedSignIn(savedEmail).provider, 'email');
  assert.throws(() => parseSavedSignIn(JSON.stringify({ ...JSON.parse(savedEmail), provider: 'apple' })));

  const unavailable = new AccountService(null);
  await unavailable.restore(); await unavailable.signIn(); await unavailable.signOut();
  assert.equal(unavailable.getSnapshot().phase, 'unavailable');

  let f = fixture(); await f.service.restore();
  const one = f.service.signIn(); const duplicate = f.service.signIn();
  assert.equal(one, duplicate, 'Repeated taps share one sign-in request');
  await one;
  assert.equal(f.calls.apple, 1); assert.equal(f.calls.signIn, 1);
  assert.equal(f.service.getSnapshot().phase, 'signed-in');
  assert.equal(parseSavedSignIn(f.stored()).appleUserId, appleId);
  await f.service.signOut();
  assert.equal(f.stored(), null); assert.equal(f.service.getSnapshot().phase, 'signed-out');

  f = fixture(); await f.service.restore(); await f.service.signIn();
  await f.service.deleteAccount('', true);
  assert.equal(f.calls.delete, 1, 'Apple deletion reaches the server after native reauthentication');
  assert.equal(f.calls.apple, 2, 'Apple deletion requests a fresh authorization code');
  assert.equal(f.calls.deviceErase, 1);
  assert.equal(f.stored(), null);
  f = fixture(); await f.service.restore(); await f.service.signIn();
  f.control.authorizationCode = null;
  await f.service.deleteAccount('');
  assert.equal(f.calls.delete, 0, 'Missing Apple authorization code cannot delete the account');
  assert.ok(f.stored(), 'Failed Apple reauthentication preserves the saved session');
  f = fixture(); await f.service.restore(); await f.service.signIn();
  f.control.nativeError = new AccountFailure('cancelled');
  await f.service.deleteAccount('');
  assert.equal(f.service.getSnapshot().phase, 'signed-in');
  assert.equal(f.service.getSnapshot().error, undefined, 'Canceling Apple reauthentication is not a deletion error');
  assert.equal(f.calls.delete, 0);
  assert.ok(f.stored(), 'Canceling deletion preserves the saved session');

  f = fixture(); await f.service.restore();
  await f.service.createEmailAccount('TEST@example.test', 'secure-password');
  assert.equal(f.service.getSnapshot().phase, 'check-email');
  assert.equal(f.stored(), null, 'Unconfirmed signup cannot become a signed-in account');
  await f.service.signInWithEmail('test@example.test', 'secure-password');
  assert.equal(f.service.getSnapshot().provider, 'email');
  assert.equal(parseSavedSignIn(f.stored()).provider, 'email');
  assert.equal(f.calls.apple, 0);
  f.control.verified = emailResult;
  f.control.available = false;
  await f.service.restore();
  assert.equal(f.service.getSnapshot().phase, 'signed-in', 'Email restore does not require Apple availability');
  await f.service.signOut();
  assert.equal(f.stored(), null);
  f = fixture(); await f.service.restore(); await f.service.signInWithEmail('test@example.test', 'secure-password');
  await f.service.deleteAccount('short');
  assert.equal(f.calls.delete, 0);
  assert.equal(f.service.getSnapshot().phase, 'signed-in');
  f.control.serverError = new Error('Temporary outage');
  await f.service.deleteAccount('secure-password', true);
  assert.equal(f.service.getSnapshot().phase, 'signed-in', 'A failed deletion preserves the account session');
  assert.equal(f.calls.deviceErase, 0, 'Cloud failure cannot erase device data');
  assert.ok(f.stored(), 'A failed deletion preserves saved credentials');
  f.control.serverError = null;
  await f.service.deleteAccount('secure-password');
  assert.equal(f.calls.delete, 2);
  assert.equal(f.stored(), null);
  assert.equal(f.service.getSnapshot().phase, 'signed-out');
  assert.equal(f.calls.deviceErase, 0, 'Keep-data choice preserves device data');
  f = fixture(); await f.service.restore(); await f.service.signInWithEmail('test@example.test', 'secure-password');
  await f.service.deleteAccount('secure-password', true);
  assert.equal(f.calls.deviceErase, 1);
  assert.equal(f.service.getSnapshot().phase, 'signed-out');
  f = fixture(); await f.service.restore(); await f.service.signInWithEmail('test@example.test', 'secure-password');
  f.control.deviceError = new Error('Synthetic local failure');
  await f.service.deleteAccount('secure-password', true);
  assert.equal(f.stored(), null, 'Cloud deletion still clears saved sign-in after a local failure');
  assert.equal(f.service.getSnapshot().phase, 'signed-out');
  assert.equal(f.service.getSnapshot().error, true, 'Local failure offers a retry path');
  f = fixture(); await f.service.restore(); await f.service.signInWithEmail('test@example.test', 'secure-password');
  f.control.removeError = true;
  await f.service.deleteAccount('secure-password', true);
  assert.equal(f.calls.deviceErase, 0, 'Secure credential cleanup failure does not start device erase');
  assert.equal(f.service.getSnapshot().phase, 'problem');
  f = fixture(); await f.service.restore();
  await f.service.createEmailAccount('invalid', 'short');
  assert.equal(f.calls.emailCreate, 0);
  f = fixture(); await f.service.restore();
  await f.service.requestPasswordReset('TEST@example.test');
  assert.equal(f.service.getSnapshot().phase, 'reset-email-sent');
  await f.service.restore();
  assert.equal(f.service.getSnapshot().phase, 'reset-email-sent', 'Returning from Mail preserves code entry');
  assert.equal(f.stored(), null, 'Recovery request never stores a session');
  await f.service.completePasswordReset('test@example.test', 'wrong', 'secure-password');
  assert.equal(f.calls.resetComplete, 0, 'Invalid recovery code stays on device');
  await f.service.completePasswordReset('test@example.test', '123456', 'secure-password');
  assert.equal(f.service.getSnapshot().phase, 'signed-out');
  assert.equal(f.stored(), null, 'Recovery cannot silently sign in');
  f = fixture(); await f.service.restore(); await f.service.requestPasswordReset('test@example.test');
  f.control.serverError = new Error('PRIVATE RESET TOKEN');
  await f.service.completePasswordReset('test@example.test', '123456', 'secure-password');
  assert.equal(f.service.getSnapshot().phase, 'reset-email-sent');
  assert.ok(!JSON.stringify(f.service.getSnapshot()).includes('PRIVATE RESET TOKEN'));

  for (const patch of [{ badState: true }, { token: null }, { token: 'malformed' },
    { nativeError: new AccountFailure('cancelled') }, { serverError: new Error('PRIVATE AUTH ERROR') },
    { verified: { ...result(), appleUserId: 'different-user' } }, { writeError: true }]) {
    f = fixture(); Object.assign(f.control, patch); await f.service.restore(); await f.service.signIn();
    assert.equal(f.stored(), null); assert.equal(f.service.getSnapshot().phase, 'signed-out');
    assert.ok(!JSON.stringify(f.service.getSnapshot()).includes('PRIVATE AUTH ERROR'));
    if (patch.badState || patch.token === null || patch.token === 'malformed' || patch.nativeError) assert.equal(f.calls.signIn, 0);
    if (patch.nativeError) assert.ok(!f.service.getSnapshot().error, 'Cancellation is not a sign-in failure');
  }
  f = fixture(); f.control.verified = { ...result(), user: { id: userId } };
  await f.service.restore(); await f.service.signIn();
  assert.equal(f.service.getSnapshot().phase, 'signed-in', 'Missing email is supported');

  f = fixture(original); f.control.verified = { ...result(), refreshToken: 'n'.repeat(48) };
  await f.service.restore();
  assert.equal(f.service.getSnapshot().phase, 'signed-in');
  assert.equal(parseSavedSignIn(f.stored()).refreshToken, 'n'.repeat(48), 'Rotated refresh credential is committed');
  f = fixture(original); f.control.serverError = new Error('Offline'); await f.service.restore();
  assert.equal(f.service.getSnapshot().phase, 'offline'); assert.equal(f.stored(), original);
  f.control.serverError = null; await f.service.restore(); assert.equal(f.service.getSnapshot().phase, 'signed-in');
  f = fixture(original); f.control.serverError = new AccountFailure('expired'); await f.service.restore();
  assert.equal(f.stored(), null); assert.equal(f.service.getSnapshot().phase, 'signed-out');
  f = fixture(original); f.control.revoked = true; await f.service.restore();
  assert.equal(f.stored(), null); assert.equal(f.calls.refresh, 0);
  f = fixture(original); const stop = f.service.watchRevoke(); await f.service.restore(); f.revoke(); await tick();
  assert.equal(f.stored(), null); assert.equal(f.service.getSnapshot().phase, 'signed-out'); stop();
  f = fixture(original); f.control.removeError = true; await f.service.signOut();
  assert.equal(f.stored(), original); assert.equal(f.service.getSnapshot().phase, 'problem');
  f.control.removeError = false; await f.service.signOut(); assert.equal(f.stored(), null);
  f = fixture(original); f.control.serverError = new Error('Offline'); await f.service.signOut();
  assert.equal(f.stored(), null, 'Local sign-out succeeds even when remote revocation fails');
  f = fixture(original); f.control.verified = { ...result(), user: { id: otherId } }; await f.service.restore();
  assert.equal(f.stored(), original); assert.equal(f.service.getSnapshot().phase, 'problem', 'Restoration cannot switch accounts');
  f = fixture('{damaged'); await f.service.restore(); await f.service.signIn();
  assert.equal(f.stored(), '{damaged'); assert.equal(f.calls.apple, 0, 'Corruption cannot be overwritten implicitly');
  await f.service.signOut(); assert.equal(f.stored(), null, 'Explicit sign-out can clear the damaged auth record');
  f = fixture(original); f.ports.apple.watchRevoke = () => { throw new Error('Missing native event bridge'); };
  f.service.watchRevoke(); await f.service.restore();
  assert.equal(f.service.getSnapshot().phase, 'unavailable'); assert.equal(f.stored(), original);

  f = fixture(); await f.service.restore();
  let release; f.control.pause = new Promise(resolve => { release = resolve; });
  const pending = f.service.signIn(); await tick(); const logout = f.service.signOut(); const resume = f.service.restore();
  release(); await Promise.all([pending, logout, resume]);
  assert.equal(f.stored(), null); assert.equal(f.service.getSnapshot().phase, 'signed-out', 'Queued sign-out/resume cannot resurrect an account');
  f = fixture(); await f.service.restore(); f.control.pause = new Promise(resolve => { release = resolve; });
  const abandoned = f.service.signIn(); await tick(); f.service.dispose(); release(); await abandoned;
  assert.equal(f.stored(), null); assert.equal(f.calls.signIn, 0, 'A closed controller discards a late Apple response');

  // Exercise the native adapter's hashing, keychain options and disabled setup path with synthetic native modules.
  const secureValues = new Map(); let nativeOptions; let configured = 0;
  const nativeImports = {
    'react-native-url-polyfill/auto': {},
    './account-model': model, './account-service': { AccountService },
    './supabase-account': { createSupabaseBackend() { configured++; return {
      signIn: async () => result(), signUpEmail: async () => {},
      signInEmail: async () => ({ ...result(), appleUserId: undefined }),
      requestPasswordReset: async () => {}, completePasswordReset: async () => {},
      refresh: async (_, provider) => provider === 'email' ? { ...result(), appleUserId: undefined } : result(),
      signOut: async () => {}, reset() {},
    }; } },
    'expo-crypto': { getRandomBytesAsync: async () => new Uint8Array(32).fill(7), randomUUID: () => '33333333-3333-4333-8333-333333333333',
      CryptoDigestAlgorithm: { SHA256: 'SHA256' }, digestStringAsync: async (_, value) => createHash('sha256').update(value).digest('hex') },
    'expo-secure-store': { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'unlocked-device-only', isAvailableAsync: async () => true,
      getItemAsync: async (key, options) => secureValues.get(options.keychainService + '/' + key) ?? null,
      setItemAsync: async (key, value, options) => {
        assert.equal(options.keychainAccessible, 'unlocked-device-only');
        assert.equal(options.keychainService, 'HypertrophyIQ.account.v1.abcdefghijklmnopqrst');
        assert.equal(key, 'hypertrophyiq.apple-sign-in.v1.abcdefghijklmnopqrst'); secureValues.set(options.keychainService + '/' + key, value);
      },
      deleteItemAsync: async (key, options) => { secureValues.delete(options.keychainService + '/' + key); } },
    'expo-apple-authentication': { AppleAuthenticationScope: { EMAIL: 1 }, AppleAuthenticationCredentialState: { AUTHORIZED: 1, REVOKED: 0, NOT_FOUND: 2, TRANSFERRED: 3 },
      isAvailableAsync: async () => true, getCredentialStateAsync: async () => 1, addRevokeListener: () => ({ remove() {} }),
      signInAsync: async options => { nativeOptions = options; return { user: appleId, state: options.state,
        identityToken: 'e30.e30.synthetic', authorizationCode: 'apple-authorization-code' }; } },
    './device-data': { eraseDeviceData() {} },
  };
  const disabled = loader(nativeImports, { process: { env: {} } })('./account-platform.ios').createAccountService();
  assert.equal(disabled.getSnapshot().phase, 'unavailable'); assert.equal(configured, 0);
  const missingModule = { ...nativeImports };
  Object.defineProperty(missingModule, 'expo-apple-authentication', { get() { throw new Error('Native module not linked'); } });
  assert.equal(loader(missingModule, { process: { env: {} } })('./account-platform.ios').createAccountService().getSnapshot().phase, 'unavailable');
  const nativeEnvironment = { EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN: 'true', EXPO_PUBLIC_SUPABASE_URL: config.url, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.key };
  assert.equal(loader(missingModule, { process: { env: nativeEnvironment } })('./account-platform.ios').createAccountService().getSnapshot().phase, 'unavailable');
  const emailWithoutApple = loader(missingModule, { process: { env: { ...nativeEnvironment,
    EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN: 'false', EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN: 'true' } } })('./account-platform.ios').createAccountService();
  await emailWithoutApple.restore();
  assert.equal(emailWithoutApple.getSnapshot().phase, 'signed-out', 'Email-only builds do not load the Apple native module');
  await emailWithoutApple.requestPasswordReset('test@example.test');
  assert.equal(emailWithoutApple.getSnapshot().phase, 'reset-email-sent');
  const native = loader(nativeImports, { process: { env: { EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN: 'true',
    EXPO_PUBLIC_SUPABASE_URL: config.url, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.key } } })('./account-platform.ios').createAccountService();
  await native.restore(); await native.signIn();
  assert.equal(native.getSnapshot().phase, 'signed-in');
  assert.equal(nativeOptions.nonce, createHash('sha256').update('07'.repeat(32)).digest('hex'));
  assert.deepEqual(Array.from(nativeOptions.requestedScopes), [1], 'Unused full name is not requested');
  const otherProject = loader(nativeImports, { process: { env: { ...nativeEnvironment,
    EXPO_PUBLIC_SUPABASE_URL: 'https://differentprojectref.supabase.co' } } })('./account-platform.ios').createAccountService();
  await otherProject.restore(); assert.equal(otherProject.getSnapshot().phase, 'signed-out');
  assert.equal(secureValues.size, 1, 'A project switch must not read or transmit the other project credential');
  await otherProject.signOut(); assert.equal(secureValues.size, 1, 'Sign-out only clears the configured project');
  await native.signOut(); assert.equal(secureValues.size, 0);
  const emailNative = loader(nativeImports, { process: { env: { EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN: 'true',
    EXPO_PUBLIC_SUPABASE_URL: config.url, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.key } } })('./account-platform.ios').createAccountService();
  await emailNative.restore();
  await emailNative.createEmailAccount('test@example.test', 'secure-password');
  assert.equal(emailNative.getSnapshot().phase, 'check-email');
  await emailNative.signInWithEmail('test@example.test', 'secure-password');
  assert.equal(emailNative.getSnapshot().provider, 'email');
  await emailNative.restore();
  assert.equal(emailNative.getSnapshot().phase, 'signed-in');
  await emailNative.signOut();
  console.log('Accounts: disabled setup, nonce/state binding, server identity matching, secure credential lifecycle, retry, revocation, races and native adapter mechanics passed (synthetic only).');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

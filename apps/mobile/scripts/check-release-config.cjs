const assert = require('node:assert/strict');
const config = require('../app.config.js');
const staticConfig = require('../app.json').expo;
const eas = require('../eas.json');

for (const name of ['preview', 'testflight']) {
  const profile = eas.build[name];
  assert.notEqual(profile.developmentClient, true, `${name} must run bundled without Metro`);
  assert.notEqual(profile.ios?.simulator, true, `${name} must target a physical iPhone`);
  for (const flag of ['EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN', 'EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN']) {
    assert.equal(profile.env?.[flag], 'false', `${name} must keep unapproved account features disabled`);
  }
}

assert.equal(eas.build.preview.environment, 'preview', 'Device preview uses preview environment only');
assert.equal(eas.build.simulator.environment, 'development', 'Simulator uses development environment only');
assert.equal(eas.build.testflight.distribution, 'store');
assert.equal(eas.build.testflight.environment, 'preview');
assert.equal(eas.build.release.distribution, 'store');
assert.equal(eas.build.release.environment, 'production');
assert.equal(eas.build.release.env.APP_RELEASE_PROFILE, 'release');
assert.equal(staticConfig.ios.bundleIdentifier, 'com.nahorgs.hypertrophyiq');
assert.equal(config({ config: staticConfig }), staticConfig, 'Local development keeps the static Expo config');

const names = ['APP_RELEASE_PROFILE', 'EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN', 'EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN',
  'EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_PRIVACY_POLICY_URL', 'EXPO_PUBLIC_SUPPORT_URL'];
const original = Object.fromEntries(names.map(name => [name, process.env[name]]));
try {
  process.env.APP_RELEASE_PROFILE = 'testflight';
  assert.equal(config({ config: staticConfig }), staticConfig, 'Internal TestFlight can test earlier milestones');
  process.env.APP_RELEASE_PROFILE = 'release';
  delete process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN;
  assert.throws(() => config({ config: staticConfig }), /requires configured Apple and email sign-in/);
  process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN = 'true';
  assert.throws(() => config({ config: staticConfig }), /requires configured Apple and email sign-in/);
  process.env.EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN = 'true';
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_' + 'a'.repeat(32);
  assert.throws(() => config({ config: staticConfig }), /registered bundle ID/);
  const configured = { ...staticConfig, ios: { ...staticConfig.ios, bundleIdentifier: staticConfig.ios.bundleIdentifier },
    extra: { eas: { projectId: '11111111-1111-4111-8111-111111111111' } },
    icon: 'assets/images/workout-background.png' };
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://invalid.example.test';
  assert.throws(() => config({ config: configured }), /requires configured Apple and email sign-in/);
  process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
  assert.throws(() => config({ config: { ...configured, icon: '../outside.png' } }), /local final app icon/);
  assert.throws(() => config({ config: configured }), /public HTTPS privacy policy URL/);
  process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL = 'http://example.com/privacy';
  assert.throws(() => config({ config: configured }), /public HTTPS privacy policy URL/);
  for (const invalid of ['https://example.com/privacy', 'https://sub.example.com/privacy', 'https://localhost/privacy', 'https://127.0.0.1/privacy',
    'https://policy.local/privacy', 'https://[::1]/privacy']) {
    process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL = invalid;
    assert.throws(() => config({ config: configured }), /public HTTPS privacy policy URL/);
  }
  process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL = 'https://privacy.hypertrophyiq.com/privacy';
  assert.throws(() => config({ config: configured }), /public HTTPS support page URL/);
  process.env.EXPO_PUBLIC_SUPPORT_URL = 'https://support.hypertrophyiq.com/support';
  assert.equal(config({ config: configured }), configured, 'Configured release links pass the syntax gate');
  process.env.EXPO_PUBLIC_SUPPORT_URL = 'https://user:secret@support.hypertrophyiq.com/support';
  assert.throws(() => config({ config: configured }), /public HTTPS support page URL/);
} finally {
  for (const name of names) {
    if (original[name] === undefined) delete process.env[name];
    else process.env[name] = original[name];
  }
}
console.log('Release config guard: account, identity, icon and public-link requirements fail closed; internal TestFlight remains available for device testing.');

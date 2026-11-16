const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  if (process.env.APP_RELEASE_PROFILE !== 'release') return config;

  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let validUrl = false;
  try {
    const parsed = new URL(url);
    validUrl = parsed.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/.test(parsed.hostname) &&
      !parsed.username && !parsed.password && !parsed.port && !parsed.search && !parsed.hash && parsed.pathname === '/';
  } catch { /* Missing or malformed public project URL. */ }
  if (process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN !== 'true' || process.env.EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN !== 'true' || !validUrl ||
      !/^sb_publishable_[A-Za-z0-9_-]{16,256}$/.test(key ?? '')) {
    throw new Error('Release requires configured Apple and email sign-in and a valid public Supabase project.');
  }
  if (!config.ios?.usesAppleSignIn || !config.plugins?.includes('expo-apple-authentication')) {
    throw new Error('Release requires the Apple sign-in capability and plugin.');
  }
  if (!/^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z][A-Za-z0-9-]*){2,}$/.test(config.ios?.bundleIdentifier ?? '') ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(config.extra?.eas?.projectId ?? '')) {
    throw new Error('Release requires the registered bundle ID and Expo project ID.');
  }
  const icon = typeof config.icon === 'string' ? path.resolve(__dirname, config.icon) : '';
  if (!icon.startsWith(__dirname + path.sep) || path.extname(icon).toLowerCase() !== '.png' ||
      !fs.existsSync(icon)) {
    throw new Error('Release requires a local final app icon.');
  }
  for (const [name, value] of [
    ['privacy policy', process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL],
    ['support page', process.env.EXPO_PUBLIC_SUPPORT_URL],
  ]) {
    let valid = false;
    try {
      const parsed = new URL(value);
      const host = parsed.hostname.toLowerCase();
      valid = parsed.protocol === 'https:' && Boolean(parsed.hostname) && !parsed.username && !parsed.password &&
        !parsed.port && !parsed.hash && !parsed.search && host.includes('.') && !host.startsWith('[') &&
        !/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) &&
        !/(?:^|\.)(?:localhost|local|internal|example|test|invalid)$/.test(host) &&
        !/(?:^|\.)example\.(?:com|net|org)$/.test(host);
    } catch { /* Missing or malformed public URL. */ }
    if (!valid) throw new Error(`Release requires a public HTTPS ${name} URL.`);
  }
  return config;
};

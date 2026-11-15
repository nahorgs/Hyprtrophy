import 'react-native-url-polyfill/auto';
import { accountConfig, AccountFailure } from './account-model';
import { AccountService } from './account-service';
import { createSupabaseBackend } from './supabase-account';
import { eraseDeviceData } from './device-data';

export function createAccountService() {
  const config = accountConfig(process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN === 'true' || process.env.EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN === 'true' ? 'true' : 'false',
    process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!config) return new AccountService(null, 'setup');
  const appleEnabled = process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN === 'true';
  let Apple: typeof import('expo-apple-authentication') | null = null;
  let Crypto: typeof import('expo-crypto') | null = null;
  let SecureStore: typeof import('expo-secure-store');
  try {
    SecureStore = require('expo-secure-store');
    if (appleEnabled) {
      Apple = require('expo-apple-authentication');
      Crypto = require('expo-crypto');
    }
  } catch {
    // An older installed native binary must retain local logging after a JS update.
    return new AccountService(null, 'platform');
  }
  // A staging/production project switch must never send the other project's refresh token.
  const project = new URL(config.url).hostname.split('.')[0];
  const key = 'hypertrophyiq.apple-sign-in.v1.' + project;
  const secureOptions = { keychainService: 'HypertrophyIQ.account.v1.' + project, keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  return new AccountService({
    deviceData: { erase: async () => eraseDeviceData() },
    storage: {
      read: () => SecureStore.getItemAsync(key, secureOptions),
      write: value => SecureStore.setItemAsync(key, value, secureOptions),
      remove: () => SecureStore.deleteItemAsync(key, secureOptions),
    },
    apple: {
      available: async () => appleEnabled && Apple !== null && await Apple.isAvailableAsync() && await SecureStore.isAvailableAsync(),
      async challenge() {
        const crypto = Crypto;
        if (!crypto) throw new AccountFailure('invalid');
        const bytes = await crypto.getRandomBytesAsync(32);
        const nonce = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        return { nonce, hash: await crypto.digestStringAsync(crypto.CryptoDigestAlgorithm.SHA256, nonce), state: crypto.randomUUID() };
      },
      async signIn(options) {
        const apple = Apple;
        if (!apple) throw new AccountFailure('invalid');
        try {
          // The local profile stays separate; do not request/store an unused full name.
          return await apple.signInAsync({ ...options, requestedScopes: [apple.AppleAuthenticationScope.EMAIL] });
        } catch (error) {
          if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_REQUEST_CANCELED') throw new AccountFailure('cancelled');
          throw new AccountFailure('network');
        }
      },
      async credentialState(user) {
        const apple = Apple;
        if (!apple) throw new AccountFailure('invalid');
        const state = await apple.getCredentialStateAsync(user);
        if (state === apple.AppleAuthenticationCredentialState.AUTHORIZED) return 'authorized';
        if ([apple.AppleAuthenticationCredentialState.REVOKED, apple.AppleAuthenticationCredentialState.NOT_FOUND,
          apple.AppleAuthenticationCredentialState.TRANSFERRED].includes(state)) return 'revoked';
        throw new AccountFailure('network');
      },
      watchRevoke(listener) { const subscription = Apple?.addRevokeListener(listener); return () => subscription?.remove(); },
    },
    backend: createSupabaseBackend(config),
  });
}

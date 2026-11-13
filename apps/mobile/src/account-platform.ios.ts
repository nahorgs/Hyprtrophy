import 'react-native-url-polyfill/auto';
import { accountConfig, AccountFailure } from './account-model';
import { AccountService } from './account-service';
import { createSupabaseBackend } from './supabase-account';

export function createAccountService() {
  const config = accountConfig(process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN,
    process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!config) return new AccountService(null, 'setup');
  let Apple: typeof import('expo-apple-authentication');
  let Crypto: typeof import('expo-crypto');
  let SecureStore: typeof import('expo-secure-store');
  try {
    Apple = require('expo-apple-authentication');
    Crypto = require('expo-crypto');
    SecureStore = require('expo-secure-store');
  } catch {
    // An older installed native binary must retain local logging after a JS update.
    return new AccountService(null, 'platform');
  }
  // A staging/production project switch must never send the other project's refresh token.
  const project = new URL(config.url).hostname.split('.')[0];
  const key = 'hypertrophyiq.apple-sign-in.v1.' + project;
  const secureOptions = { keychainService: 'HypertrophyIQ.account.v1.' + project, keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  return new AccountService({
    storage: {
      read: () => SecureStore.getItemAsync(key, secureOptions),
      write: value => SecureStore.setItemAsync(key, value, secureOptions),
      remove: () => SecureStore.deleteItemAsync(key, secureOptions),
    },
    apple: {
      available: async () => await Apple.isAvailableAsync() && await SecureStore.isAvailableAsync(),
      async challenge() {
        const bytes = await Crypto.getRandomBytesAsync(32);
        const nonce = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        return { nonce, hash: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce), state: Crypto.randomUUID() };
      },
      async signIn(options) {
        try {
          // The local profile stays separate; do not request/store an unused full name.
          return await Apple.signInAsync({ ...options, requestedScopes: [Apple.AppleAuthenticationScope.EMAIL] });
        } catch (error) {
          if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_REQUEST_CANCELED') throw new AccountFailure('cancelled');
          throw new AccountFailure('network');
        }
      },
      async credentialState(user) {
        const state = await Apple.getCredentialStateAsync(user);
        if (state === Apple.AppleAuthenticationCredentialState.AUTHORIZED) return 'authorized';
        if ([Apple.AppleAuthenticationCredentialState.REVOKED, Apple.AppleAuthenticationCredentialState.NOT_FOUND,
          Apple.AppleAuthenticationCredentialState.TRANSFERRED].includes(state)) return 'revoked';
        throw new AccountFailure('network');
      },
      watchRevoke(listener) { const subscription = Apple.addRevokeListener(listener); return () => subscription.remove(); },
    },
    backend: createSupabaseBackend(config),
  });
}

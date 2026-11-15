import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { createAccountService } from './account-platform';
import type { AccountService } from './account-service';

const AccountContext = createContext<AccountService | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [service] = useState(createAccountService);
  const lifecycle = useRef(0);
  useEffect(() => {
    const cycle = ++lifecycle.current;
    void service.restore();
    const stopWatching = service.watchRevoke();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void service.restore(); });
    const timer = setInterval(() => {
      const state = service.getSnapshot();
      if (AppState.currentState === 'active' && (state.phase === 'offline' ||
          (state.phase === 'signed-in' && (state.expiresAt ?? 0) <= Date.now() / 1000 + 120))) void service.restore();
    }, 60000);
    return () => {
      stopWatching(); subscription.remove(); clearInterval(timer);
      // React development Strict Mode may immediately reattach the same provider.
      queueMicrotask(() => { if (lifecycle.current === cycle) service.dispose(); });
    };
  }, [service]);
  return <AccountContext.Provider value={service}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const service = useContext(AccountContext);
  if (!service) throw new Error('AccountProvider is required');
  const state = useSyncExternalStore(service.subscribe, service.getSnapshot, service.getSnapshot);
  return { state, signIn: service.signIn, createEmailAccount: service.createEmailAccount,
    signInWithEmail: service.signInWithEmail, requestPasswordReset: service.requestPasswordReset,
    completePasswordReset: service.completePasswordReset, deleteAccount: service.deleteAccount,
    signOut: service.signOut, retry: service.restore };
}

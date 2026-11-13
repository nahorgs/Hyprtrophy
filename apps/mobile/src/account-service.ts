import { AccountFailure, parseSavedSignIn, savedSignIn, validAppleUser, type AccountState, type VerifiedSignIn } from './account-model';

export type AccountPorts = {
  storage: { read(): Promise<string | null>; write(value: string): Promise<void>; remove(): Promise<void> };
  apple: {
    available(): Promise<boolean>;
    challenge(): Promise<{ nonce: string; hash: string; state: string }>;
    signIn(options: { nonce: string; state: string }): Promise<{ user: string; state: string | null; identityToken: string | null }>;
    credentialState(user: string): Promise<'authorized' | 'revoked'>;
    watchRevoke(listener: () => void): () => void;
  };
  backend: {
    signIn(token: string, nonce: string): Promise<VerifiedSignIn>;
    refresh(token: string): Promise<VerifiedSignIn>;
    signOut(): Promise<void>;
    reset(): void;
  };
};

/** Only auth credentials cross these ports. Device workouts/profile are never passed in. */
export class AccountService {
  private state: AccountState;
  private listeners = new Set<() => void>();
  private queue = Promise.resolve();
  private signingIn?: Promise<void>;
  private checking?: Promise<void>;
  private closed = false;
  private revocationWatchFailed = false;
  constructor(private ports: AccountPorts | null, reason: 'setup' | 'platform' = 'setup') {
    this.state = ports ? { phase: 'checking' } : { phase: 'unavailable', reason };
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(state: AccountState) {
    if (this.closed) return;
    this.state = state;
    for (const listener of this.listeners) listener();
  }
  private enqueue(action: () => Promise<void>) {
    const next = this.queue.then(async () => { if (!this.closed) await action(); });
    this.queue = next.catch(() => {});
    return next;
  }
  private assertOpen() { if (this.closed) throw new AccountFailure('cancelled'); }
  private async save(result: VerifiedSignIn, appleUser: string, userId?: string) {
    const raw = savedSignIn(result, appleUser, userId);
    this.assertOpen();
    try { await this.ports!.storage.write(raw); } catch { throw new AccountFailure('storage'); }
    this.assertOpen();
    this.publish({ phase: 'signed-in', user: { id: result.user.id, email: result.user.email }, expiresAt: result.expiresAt });
  }
  restore = (): Promise<void> => {
    if (!this.ports) return Promise.resolve();
    if (this.checking) return this.checking;
    this.checking = this.enqueue(async () => {
      const p = this.ports!;
      this.publish({ phase: 'checking' });
      let saved;
      try {
        if (!await p.apple.available() || this.revocationWatchFailed) { p.backend.reset(); this.publish({ phase: 'unavailable', reason: 'platform' }); return; }
        const raw = await p.storage.read();
        if (raw === null) { p.backend.reset(); this.publish({ phase: 'signed-out' }); return; }
        saved = parseSavedSignIn(raw);
      } catch {
        p.backend.reset();
        this.publish({ phase: 'problem', error: true, message: 'Your saved sign-in couldn’t load. Retry, or sign out on this device to clear it.' });
        return;
      }
      try {
        if (await p.apple.credentialState(saved.appleUserId) === 'revoked') { await this.clear('Apple access has ended. You can sign in again.'); return; }
        const result = await p.backend.refresh(saved.refreshToken);
        await this.save(result, saved.appleUserId, saved.userId);
      } catch (error) {
        p.backend.reset();
        if (error instanceof AccountFailure && error.kind === 'expired') {
          await this.clear('Your sign-in has expired. Sign in again when you’re ready.');
        } else if (error instanceof AccountFailure && (error.kind === 'invalid' || error.kind === 'storage')) {
          this.publish({ phase: 'problem', error: true, message: 'Your sign-in couldn’t be verified or saved securely. Retry, or sign out on this device.' });
        } else {
          this.publish({ phase: 'offline', error: true, message: 'Your account couldn’t be checked. Retry when connected. Local workout logging is still available.' });
        }
      }
    }).finally(() => { this.checking = undefined; });
    return this.checking;
  };
  signIn = (): Promise<void> => {
    if (!this.ports) return Promise.resolve();
    if (this.signingIn) return this.signingIn;
    this.signingIn = this.enqueue(async () => {
      // Never replace a remembered account implicitly, even after a failed restore.
      if (this.state.phase !== 'signed-out') return;
      const p = this.ports!;
      this.publish({ phase: 'signing-in' });
      try {
        const challenge = await p.apple.challenge();
        if (!/^[a-f0-9]{64}$/.test(challenge.nonce) || !/^[a-f0-9]{64}$/.test(challenge.hash) ||
            !/^[a-zA-Z0-9_-]{16,128}$/.test(challenge.state)) throw new AccountFailure('invalid');
        const credential = await p.apple.signIn({ nonce: challenge.hash, state: challenge.state });
        this.assertOpen();
        if (credential.state !== challenge.state || !validAppleUser(credential.user) ||
            typeof credential.identityToken !== 'string' || credential.identityToken.length > 16384 ||
            !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential.identityToken)) throw new AccountFailure('invalid');
        const result = await p.backend.signIn(credential.identityToken, challenge.nonce);
        await this.save(result, credential.user);
      } catch (error) {
        p.backend.reset();
        if (error instanceof AccountFailure && error.kind === 'cancelled') this.publish({ phase: 'signed-out' });
        else this.publish({ phase: 'signed-out', error: true, message: error instanceof AccountFailure && error.kind === 'storage'
          ? 'Your sign-in couldn’t be saved securely. Try again.' : 'Apple sign-in couldn’t complete. Try again, or continue without an account.' });
      }
    }).finally(() => { this.signingIn = undefined; });
    return this.signingIn;
  };
  private async clear(message: string) {
    const p = this.ports!;
    this.publish({ phase: 'signing-out' });
    try { await p.storage.remove(); }
    catch {
      p.backend.reset();
      this.publish({ phase: 'problem', error: true, message: 'Your saved sign-in couldn’t be cleared. Try signing out again.' });
      return;
    }
    // Local sign-out succeeds even during a service outage. Remote revocation is best effort.
    try { await p.backend.signOut(); } catch { /* No raw auth errors or tokens enter logs/UI. */ }
    p.backend.reset();
    this.publish({ phase: 'signed-out', message });
  }
  signOut = () => this.ports ? this.enqueue(() => this.clear('Signed out on this device.')) : Promise.resolve();
  watchRevoke = () => {
    try {
      return this.ports?.apple.watchRevoke(() => { void this.enqueue(() => this.clear('Apple access has ended. Sign in again when you’re ready.')); }) ?? (() => {});
    } catch {
      this.revocationWatchFailed = true;
      this.publish({ phase: 'unavailable', reason: 'platform' });
      return () => {};
    }
  };
  dispose() { this.closed = true; this.listeners.clear(); this.ports?.backend.reset(); }
}

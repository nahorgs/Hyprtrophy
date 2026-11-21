import { AccountFailure, parseSavedSignIn, savedSignIn, validAppleUser, type AccountState, type VerifiedSignIn } from './account-model';

export type AccountPorts = {
  storage: { read(): Promise<string | null>; write(value: string): Promise<void>; remove(): Promise<void> };
  deviceData?: { erase(): Promise<void> };
  apple: {
    available(): Promise<boolean>;
    challenge(): Promise<{ nonce: string; hash: string; state: string }>;
    signIn(options: { nonce: string; state: string }): Promise<{
      user: string; state: string | null; identityToken: string | null; authorizationCode: string | null;
    }>;
    credentialState(user: string): Promise<'authorized' | 'revoked'>;
    watchRevoke(listener: () => void): () => void;
  };
  backend: {
    signIn(token: string, nonce: string): Promise<VerifiedSignIn>;
    signUpEmail?(email: string, password: string): Promise<void>;
    signInEmail?(email: string, password: string): Promise<VerifiedSignIn>;
    requestPasswordReset?(email: string): Promise<void>;
    completePasswordReset?(email: string, code: string, password: string): Promise<void>;
    deleteAccount?(proof: { provider: 'email'; password: string } | {
      provider: 'apple'; authorizationCode: string;
    }): Promise<void>;
    refresh(token: string, provider?: 'apple' | 'email'): Promise<VerifiedSignIn>;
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
  private async save(result: VerifiedSignIn, appleUser?: string, userId?: string) {
    const raw = savedSignIn(result, appleUser, userId);
    this.assertOpen();
    try { await this.ports!.storage.write(raw); } catch { throw new AccountFailure('storage'); }
    this.assertOpen();
    this.publish({ phase: 'signed-in', provider: appleUser ? 'apple' : 'email',
      user: { id: result.user.id, email: result.user.email }, expiresAt: result.expiresAt });
  }
  restore = (): Promise<void> => {
    if (!this.ports) return Promise.resolve();
    if (['sending-reset', 'reset-email-sent', 'resetting-password'].includes(this.state.phase)) return Promise.resolve();
    if (this.checking) return this.checking;
    this.checking = this.enqueue(async () => {
      const p = this.ports!;
      this.publish({ phase: 'checking' });
      let saved;
      try {
        const raw = await p.storage.read();
        if (raw === null) { p.backend.reset(); this.publish({ phase: 'signed-out' }); return; }
        saved = parseSavedSignIn(raw);
        if (saved.version === 1 && (!await p.apple.available() || this.revocationWatchFailed)) {
          p.backend.reset(); this.publish({ phase: 'unavailable', reason: 'platform' }); return;
        }
      } catch {
        p.backend.reset();
        this.publish({ phase: 'problem', error: true, message: 'Your saved sign-in couldn’t load. Retry, or sign out on this device to clear it.' });
        return;
      }
      try {
        if (saved.version === 1 && await p.apple.credentialState(saved.appleUserId) === 'revoked') { await this.clear('Apple access has ended. You can sign in again.'); return; }
        const result = await p.backend.refresh(saved.refreshToken, saved.version === 1 ? 'apple' : 'email');
        await this.save(result, saved.version === 1 ? saved.appleUserId : undefined, saved.userId);
      } catch (error) {
        p.backend.reset();
        if (error instanceof AccountFailure && error.kind === 'expired') {
          await this.clear('Your sign-in has expired. Sign in again when you’re ready.');
        } else if (error instanceof AccountFailure && (error.kind === 'invalid' || error.kind === 'storage')) {
          this.publish({ phase: 'problem', error: true, message: 'Your sign-in couldn’t be verified or saved securely. Retry, or sign out on this device.' });
        } else {
          this.publish({ phase: 'offline', user: { id: saved.userId }, error: true,
            message: 'Your account couldn’t be checked. Retry when connected. Local workout logging is still available.' });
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
        if (!await p.apple.available()) throw new AccountFailure('invalid');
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
  private emailAction(mode: 'create' | 'sign-in', email: string, password: string) {
    if (!this.ports) return Promise.resolve();
    return this.enqueue(async () => {
      if (!['signed-out', 'check-email', 'reset-email-sent'].includes(this.state.phase)) return;
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || password.length < 8 || password.length > 128) {
        this.publish({ phase: 'signed-out', error: true, message: 'Enter a valid email and a password of 8 to 128 characters.' }); return;
      }
      const p = this.ports!;
      this.publish({ phase: 'signing-in' });
      try {
        if (mode === 'create') {
          if (!p.backend.signUpEmail) throw new AccountFailure('invalid');
          await p.backend.signUpEmail(cleanEmail, password);
          this.publish({ phase: 'check-email', message: 'Check your inbox and confirm your email, then return here to sign in.' });
        } else {
          if (!p.backend.signInEmail) throw new AccountFailure('invalid');
          await this.save(await p.backend.signInEmail(cleanEmail, password));
        }
      } catch (error) {
        p.backend.reset();
        this.publish({ phase: 'signed-out', error: true, message: error instanceof AccountFailure && error.kind === 'storage'
          ? 'Your sign-in couldn’t be saved securely. Try again.' : mode === 'create'
            ? 'Account creation couldn’t complete. Check your connection and try again.'
            : 'Sign-in couldn’t complete. Check your email confirmation and credentials, then try again.' });
      }
    });
  }
  createEmailAccount = (email: string, password: string) => this.emailAction('create', email, password);
  signInWithEmail = (email: string, password: string) => this.emailAction('sign-in', email, password);
  requestPasswordReset = (email: string) => this.ports ? this.enqueue(async () => {
    if (!['signed-out', 'check-email', 'reset-email-sent'].includes(this.state.phase)) return;
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      this.publish({ phase: 'signed-out', error: true, message: 'Enter a valid email address.' }); return;
    }
    this.publish({ phase: 'sending-reset' });
    try {
      if (!this.ports!.backend.requestPasswordReset) throw new AccountFailure('invalid');
      await this.ports!.backend.requestPasswordReset(cleanEmail);
      this.publish({ phase: 'reset-email-sent', message: 'If an account uses this email, a reset code is on its way. Enter it here to choose a new password.' });
    } catch {
      this.ports!.backend.reset();
      this.publish({ phase: 'signed-out', error: true, message: 'Couldn’t send a reset code. Check your connection and try again.' });
    }
  }) : Promise.resolve();
  completePasswordReset = (email: string, code: string, password: string) => this.ports ? this.enqueue(async () => {
    if (this.state.phase !== 'reset-email-sent') return;
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
        !/^\d{6}$/.test(code) || password.length < 8 || password.length > 128) {
      this.publish({ phase: 'reset-email-sent', error: true, message: 'Enter your email, six-digit code and a new password of 8 to 128 characters.' }); return;
    }
    this.publish({ phase: 'resetting-password' });
    try {
      if (!this.ports!.backend.completePasswordReset) throw new AccountFailure('invalid');
      await this.ports!.backend.completePasswordReset(cleanEmail, code, password);
      this.ports!.backend.reset();
      this.publish({ phase: 'signed-out', message: 'Password changed. Sign in with your new password.' });
    } catch {
      this.ports!.backend.reset();
      this.publish({ phase: 'reset-email-sent', error: true, message: 'The code could not be verified or the password could not be changed. Request a new code if this one expired.' });
    }
  }) : Promise.resolve();
  private async clear(message: string) {
    const p = this.ports!;
    this.publish({ phase: 'signing-out' });
    try { await p.storage.remove(); }
    catch {
      p.backend.reset();
      this.publish({ phase: 'problem', error: true, message: 'Your saved sign-in couldn’t be cleared. Try signing out again.' });
      return false;
    }
    // Local sign-out succeeds even during a service outage. Remote revocation is best effort.
    try { await p.backend.signOut(); } catch { /* No raw auth errors or tokens enter logs/UI. */ }
    p.backend.reset();
    this.publish({ phase: 'signed-out', message });
    return true;
  }
  signOut = () => this.ports ? this.enqueue(async () => { await this.clear('Signed out on this device.'); }) : Promise.resolve();
  deleteAccount = (password: string, eraseLocal = false) => this.ports ? this.enqueue(async () => {
    if (this.state.phase !== 'signed-in') return;
    if (this.state.provider === 'email' && (password.length < 8 || password.length > 128)) {
      this.publish({ ...this.state, error: true, message: 'Enter your current password to delete this account.' }); return;
    }
    const previous = this.state;
    this.publish({ phase: 'deleting-account' });
    try {
      if (!this.ports!.backend.deleteAccount) throw new AccountFailure('invalid');
      if (previous.provider === 'apple') {
        if (!await this.ports!.apple.available()) throw new AccountFailure('invalid');
        const challenge = await this.ports!.apple.challenge();
        if (!/^[a-f0-9]{64}$/.test(challenge.nonce) || !/^[a-f0-9]{64}$/.test(challenge.hash) ||
            !/^[a-zA-Z0-9_-]{16,128}$/.test(challenge.state)) throw new AccountFailure('invalid');
        const credential = await this.ports!.apple.signIn({ nonce: challenge.hash, state: challenge.state });
        this.assertOpen();
        if (credential.state !== challenge.state || !validAppleUser(credential.user) ||
            typeof credential.identityToken !== 'string' || credential.identityToken.length > 16384 ||
            !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential.identityToken) ||
            typeof credential.authorizationCode !== 'string' || credential.authorizationCode.length < 16 ||
            credential.authorizationCode.length > 2048) throw new AccountFailure('invalid');
        await this.ports!.backend.deleteAccount({ provider: 'apple', authorizationCode: credential.authorizationCode });
      } else {
        await this.ports!.backend.deleteAccount({ provider: 'email', password });
      }
    } catch (error) {
      if (previous.provider === 'apple' && error instanceof AccountFailure && error.kind === 'cancelled') {
        this.publish({ ...previous, message: 'Deletion canceled. Your account was not changed.' });
        return;
      }
      this.publish({ ...previous, error: true, message: previous.provider === 'apple'
        ? 'Deletion could not be confirmed. Try Sign in with Apple again. Your local workouts and profile remain on this device.'
        : 'Deletion could not be confirmed. Check your password and connection, then retry. Your local workouts and profile remain on this device.' });
      return;
    }
    const cleared = await this.clear(eraseLocal ? 'Account deleted. Clearing device data…' :
      'Account deleted. Workouts and your profile remain on this device.');
    if (eraseLocal && cleared) {
      try {
        if (!this.ports!.deviceData) throw new Error('Device erase unavailable');
        await this.ports!.deviceData.erase();
        this.publish({ phase: 'signed-out', message: 'Account and device data deleted. Files you exported are separate.' });
      } catch {
        this.publish({ phase: 'signed-out', error: true, message: 'Account deleted, but some device data could remain. Use Settings → Erase data on this device to retry.' });
      }
    }
  }) : Promise.resolve();
  watchRevoke = () => {
    try {
      return this.ports?.apple.watchRevoke(() => { if (this.state.provider === 'apple') void this.enqueue(async () => { await this.clear('Apple access has ended. Sign in again when you’re ready.'); }); }) ?? (() => {});
    } catch {
      this.revocationWatchFailed = true;
      this.publish({ phase: 'unavailable', reason: 'platform' });
      return () => {};
    }
  };
  dispose() { this.closed = true; this.listeners.clear(); this.ports?.backend.reset(); }
}

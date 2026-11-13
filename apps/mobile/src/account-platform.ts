import { AccountService } from './account-service';

// Browser/Android accounts need a separately reviewed OAuth and session-storage path.
export function createAccountService() { return new AccountService(null, 'platform'); }

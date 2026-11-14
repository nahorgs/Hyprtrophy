import { parseProfile, profileKey, validateProfile, type UserProfile } from './profile-model';
import { assertBrowserWriteAccess } from './browser-write-access';
export function readProfile() { return parseProfile(typeof window === 'undefined' ? null : window.localStorage.getItem(profileKey)); }
export function saveProfile(value: UserProfile) { assertBrowserWriteAccess(); window.localStorage.setItem(profileKey, JSON.stringify(validateProfile(value))); }

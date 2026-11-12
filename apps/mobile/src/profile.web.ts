import { parseProfile, profileKey, validateProfile, type UserProfile } from './profile-model';
export function readProfile() { return parseProfile(typeof window === 'undefined' ? null : window.localStorage.getItem(profileKey)); }
export function saveProfile(value: UserProfile) { window.localStorage.setItem(profileKey, JSON.stringify(validateProfile(value))); }

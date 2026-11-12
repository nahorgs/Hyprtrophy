import Storage from 'expo-sqlite/kv-store';
import { parseProfile, profileKey, validateProfile, type UserProfile } from './profile-model';
export function readProfile() { return parseProfile(Storage.getItemSync(profileKey)); }
export function saveProfile(value: UserProfile) { Storage.setItemSync(profileKey, JSON.stringify(validateProfile(value))); }

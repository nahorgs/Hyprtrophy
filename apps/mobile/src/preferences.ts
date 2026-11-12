import Storage from 'expo-sqlite/kv-store';
import { appearanceKey, parseAppearance, type AppearancePreference } from './appearance-model';

export function readAppearance() {
  return parseAppearance(Storage.getItemSync(appearanceKey));
}

export function saveAppearance(value: AppearancePreference) {
  Storage.setItemSync(appearanceKey, value);
}

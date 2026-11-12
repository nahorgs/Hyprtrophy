import { appearanceKey, parseAppearance, type AppearancePreference } from './appearance-model';

export function readAppearance() {
  return parseAppearance(typeof window === 'undefined' ? null : window.localStorage.getItem(appearanceKey));
}

export function saveAppearance(value: AppearancePreference) {
  window.localStorage.setItem(appearanceKey, value);
}

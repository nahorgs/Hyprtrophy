import { appearanceKey, parseAppearance, type AppearancePreference } from './appearance-model';
import { assertBrowserWriteAccess } from './browser-write-access';
import { distanceUnitKey, parseDistanceUnit, validateDistanceUnit, type DistanceUnit } from './distance-model';

export function readAppearance() {
  return parseAppearance(typeof window === 'undefined' ? null : window.localStorage.getItem(appearanceKey));
}

export function saveAppearance(value: AppearancePreference) {
  assertBrowserWriteAccess();
  window.localStorage.setItem(appearanceKey, value);
}

export function readDistanceUnit(): DistanceUnit {
  return parseDistanceUnit(typeof window === 'undefined' ? null : window.localStorage.getItem(distanceUnitKey));
}

export function saveDistanceUnit(value: DistanceUnit) {
  assertBrowserWriteAccess();
  window.localStorage.setItem(distanceUnitKey, validateDistanceUnit(value));
}

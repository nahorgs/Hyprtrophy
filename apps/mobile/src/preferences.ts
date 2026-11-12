import Storage from 'expo-sqlite/kv-store';
import { appearanceKey, parseAppearance, type AppearancePreference } from './appearance-model';
import { distanceUnitKey, parseDistanceUnit, validateDistanceUnit, type DistanceUnit } from './distance-model';

export function readAppearance() {
  return parseAppearance(Storage.getItemSync(appearanceKey));
}

export function saveAppearance(value: AppearancePreference) {
  Storage.setItemSync(appearanceKey, value);
}

export function readDistanceUnit(): DistanceUnit {
  return parseDistanceUnit(Storage.getItemSync(distanceUnitKey));
}

export function saveDistanceUnit(value: DistanceUnit) {
  Storage.setItemSync(distanceUnitKey, validateDistanceUnit(value));
}

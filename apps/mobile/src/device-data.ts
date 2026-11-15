import Storage from 'expo-sqlite/kv-store';
import { appearanceKey } from './appearance-model';
import { distanceUnitKey } from './distance-model';
import { profileKey } from './profile-model';
import { eraseAllTrainingData } from './workouts';

/** Retryable local purge; exported/share-sheet copies are outside the app. */
export function eraseDeviceData() {
  eraseAllTrainingData();
  let failed = false;
  for (const key of [profileKey, appearanceKey, distanceUnitKey]) {
    try { Storage.removeItemSync(key); } catch { failed = true; }
  }
  if (failed) throw new Error('Some local settings could not be erased');
}

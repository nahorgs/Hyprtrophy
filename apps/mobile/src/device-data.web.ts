import { appearanceKey } from './appearance-model';
import { assertBrowserWriteAccess } from './browser-write-access';
import { distanceUnitKey } from './distance-model';
import { profileKey } from './profile-model';

const exactKeys = new Set([
  profileKey, appearanceKey, distanceUnitKey,
  'hypertrophyiq.weight-unit.v1', 'hypertrophyiq.preview.workouts.v1',
  'hypertrophyiq.preview.routines.v1', 'hypertrophyiq.preview.goals',
]);
const dailyKeys = /^hypertrophyiq\.preview\.(?:activity|macros)\./;

/** Remove this app's preview records only; other origins' data is untouched. */
export function eraseDeviceData() {
  assertBrowserWriteAccess();
  const storage = window.localStorage;
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
    .filter((key): key is string => key !== null && (exactKeys.has(key) || dailyKeys.test(key)));
  let failed = false;
  for (const key of keys) {
    try { storage.removeItem(key); } catch { failed = true; }
  }
  window.dispatchEvent(new Event('hypertrophyiq-data-changed'));
  if (failed) throw new Error('Some local records could not be erased');
}

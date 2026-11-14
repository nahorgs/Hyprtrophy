import { Button, Copy, useLocalData } from './ui';
import { readDistanceUnit } from './preferences';
import { distanceReading } from './distance-model';

export function useDistanceReading(meters?: number) {
  const { data: unit, failed, refresh } = useLocalData(readDistanceUnit);
  return { ...(failed ? { text: 'Distance unit unavailable', spoken: 'Distance unit unavailable' } : distanceReading(meters, unit)), unit, failed, refresh };
}

export function DistancePreferenceError({ failed, refresh }: { failed: boolean; refresh: () => void }) {
  return failed ? <>
    <Copy alert>Your distance unit couldn’t load. Retry, or choose it again in Settings.</Copy>
    <Button label="Retry distance unit" quiet onPress={refresh} />
  </> : null;
}

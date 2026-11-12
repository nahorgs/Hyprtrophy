import { useCallback } from 'react';
import { View } from 'react-native';
import { Button, Copy, useLocalData } from './ui';
import { displayDay, previousExercise } from './workouts';
import { weightText, type WeightUnit } from './workout-model';

export function PreviousSets({ workoutId, name, unit }: { workoutId: string; name: string; unit: WeightUnit }) {
  const read = useCallback(() => previousExercise(workoutId, name), [workoutId, name]);
  const { data, failed, refresh } = useLocalData(read);
  if (failed) return <View style={{ gap: 4 }}><Copy alert>Earlier sets couldn’t open.</Copy><Button label="Retry earlier sets" quiet onPress={refresh} /></View>;
  if (data === undefined) return <Copy>Opening earlier sets…</Copy>;
  if (!data) return <Copy>No earlier sets saved with this exercise name.</Copy>;
  return <View style={{ gap: 4 }}>
    <Copy>Last logged · {displayDay(data.day)}</Copy>
    <Copy>{data.sets.map(set => set.reps + ' reps' + (set.loadGrams === null ? ' · load not recorded' : ' × ' + weightText(set.loadGrams, unit) + ' ' + unit)).join('; ')}</Copy>
  </View>;
}

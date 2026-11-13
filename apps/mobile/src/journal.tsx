import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarControl } from './calendar';
import { sampleGoals, sampleImports } from './imported-metrics';
import { Title, useLocalData } from './ui';
import { isPastOrToday } from './workout-model';
import {
  activeWorkout, completedWorkouts, localDay, readGoals, readMacros, startWorkout,
} from './workouts';

export function useJournalDay() {
  const { day: requested } = useLocalSearchParams<{ day?: string }>();
  const router = useRouter();
  const today = localDay();
  const day = isPastOrToday(requested) ? requested : today;
  return { day, today, selectDay: (day: string) => router.setParams({ day }) };
}

export function useDailyJournal(day: string, includeTraining = false) {
  const read = useCallback(() => ({
    day, active: activeWorkout(), history: includeTraining ? completedWorkouts(day) : [],
    macros: readMacros(day), goals: readGoals(),
  }), [day, includeTraining]);
  const result = useLocalData(read);
  const stored = result.data;
  const manual = stored?.day === day ? stored.macros : undefined;
  const demo = day === localDay() ? sampleImports : undefined;
  return {
    ...result,
    activity: demo?.activity,
    nutrition: manual ? { ...manual, source: 'Manual entry' } : demo?.nutrition,
    goals: stored?.goals ?? (demo ? sampleGoals : undefined),
    exampleGoals: Boolean(demo && stored?.goals === undefined),
  };
}

export function useWorkoutAction(day: string, active: boolean, available: boolean) {
  const router = useRouter();
  const [error, setError] = useState(false);
  return {
    error,
    action: {
      label: active ? 'Resume workout' : 'Log workout',
      resume: active,
      disabled: !available,
      onPress() {
        try {
          const id = startWorkout(day);
          setError(false);
          router.navigate({ pathname: '/workout', params: { id } });
        } catch {
          setError(true);
        }
      },
    },
  };
}

export function JournalHeader({ title, subtitle, day, onSelectDay }: {
  title: string; subtitle?: string; day: string; onSelectDay: (day: string) => void;
}) {
  return (
    <View style={styles.heading}>
      <View style={styles.title}><Title title={title} subtitle={subtitle} /></View>
      <CalendarControl day={day} onSelect={onSelectDay} quiet centered={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 0 },
  title: { minWidth: 0, flexShrink: 1 },
});

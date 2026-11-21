import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarControl } from './calendar';
import { Title, useLocalData } from './ui';
import { isPastOrToday } from './workout-model';
import { useAccount } from './account-provider';
import { combineActivity } from './health-import-model';
import {
  activeWorkout, completedWorkouts, localDay, readActivity, readHealthActivity, readRecentHealthActivity, readGoals, readMacros, startWorkout,
} from './workouts';

export function useJournalDay() {
  const { day: requested } = useLocalSearchParams<{ day?: string }>();
  const router = useRouter();
  const today = localDay();
  const day = isPastOrToday(requested) ? requested : today;
  return { day, today, selectDay: (day: string) => router.setParams({ day }) };
}

export function useDailyJournal(day: string, includeTraining = false, includeHealthHistory = false) {
  const { state: account } = useAccount();
  const ownerId = account.phase === 'signed-in' || account.phase === 'offline' ? account.user?.id : undefined;
  const read = useCallback(() => ({
    day, active: activeWorkout(), history: includeTraining ? completedWorkouts(day) : [],
    macros: readMacros(day), activity: readActivity(day), health: ownerId ? readHealthActivity(ownerId, day) : undefined,
    healthWeek: ownerId && includeHealthHistory ? readRecentHealthActivity(ownerId, day) : [], goals: readGoals(),
  }), [day, includeTraining, includeHealthHistory, ownerId]);
  const result = useLocalData(read);
  // A failed read is not an absent record. Never substitute examples or relabel
  // a retained snapshot as fresh data after storage failed.
  const stored = !result.failed && result.data?.day === day ? result.data : undefined;
  const manual = stored?.day === day ? stored.macros : undefined;
  const manualActivity = stored?.activity;
  return {
    ...result,
    activity: combineActivity(manualActivity, stored?.health?.readings),
    watch: stored?.health?.watch,
    watchDetails: stored?.health?.details,
    healthCheckedAt: stored?.health?.importedAt,
    healthWeek: stored?.healthWeek ?? [],
    manualActivity,
    nutrition: manual ? { ...manual, source: 'Manual entry' } : undefined,
    goals: stored?.goals,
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

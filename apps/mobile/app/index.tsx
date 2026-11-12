import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarControl, WeekStrip } from '../src/calendar';
import { NutritionPanel, type ActivityDetail } from '../src/imported-metrics';
import { DailyOverview } from '../src/daily-overview';
import { Icon } from '../src/icon';
import { useDailyJournal, useJournalDay, useWorkoutAction } from '../src/journal';
import { Enter } from '../src/motion';
import { Button, Copy, Heading, Page, WorkoutCard, useDesktopLayout, useLocalData, usePalette } from '../src/ui';
import { readProfile } from '../src/profile';
import { profileGreeting } from '../src/profile-model';
import { displayDay } from '../src/workouts';

export default function Today() {
  const router = useRouter();
  const colors = usePalette();
  const { data: profile } = useLocalData(readProfile);
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => { const timer = setInterval(() => setHour(new Date().getHours()), 60000); return () => clearInterval(timer); }, []);
  const [actionFocused, setActionFocused] = useState(false);
  const [actionHovered, setActionHovered] = useState(false);
  const desktop = useDesktopLayout();
  const { day, today, selectDay } = useJournalDay();
  const { data, failed, refresh, activity, nutrition, goals } = useDailyJournal(day, true);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  const entries = data?.day === day ? data.history : [];
  const sets = entries.reduce((sum, workout) => sum + workout.setCount, 0);
  function openActivity(metric: ActivityDetail) {
    router.navigate({ pathname: '/activity', params: { day, metric } });
  }
  return (
    <Page tab="today" day={day} action={action} onToday={() => selectDay(today)}>
      <View style={{ gap: 0 }}>
      <Text accessibilityRole="header" style={[styles.sessionTitle, { color: colors.text }]}>{profile ? profileGreeting(profile.name, hour) : 'Welcome back'}</Text>
      <CalendarControl day={day} onSelect={selectDay} centered />
      <WeekStrip day={day} onSelect={selectDay} />
      </View>
      <Enter><View style={styles.session}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: action.disabled }} disabled={action.disabled}
          onFocus={() => setActionFocused(true)} onBlur={() => setActionFocused(false)}
          onHoverIn={() => setActionHovered(true)} onHoverOut={() => setActionHovered(false)}
          onPress={action.onPress} style={({ pressed }) => [styles.sessionAction,
            { backgroundColor: pressed || actionHovered ? colors.soft : 'transparent', borderColor: colors.accent, opacity: action.disabled ? 0.6 : 1 },
            actionFocused && { outlineWidth: 2, outlineColor: colors.accent, outlineOffset: 3, outlineStyle: 'solid' }]}>
          <Icon name={action.resume ? 'resume' : 'workouts'} size={27} color={colors.accent} />
          <Text style={[styles.sessionActionLabel, { color: colors.accent }]}>{action.label}</Text><Icon name="next" size={18} color={colors.accent} />
        </Pressable>
      </View></Enter>
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      <View style={[styles.dashboard, desktop && styles.columns]}>
        <View style={[styles.dashboard, desktop && styles.column]}>
          <DailyOverview activity={activity} goals={goals} onOpen={openActivity} />
        </View>
        <View style={[styles.dashboard, desktop && styles.column]}>
          <NutritionPanel key={day} nutrition={nutrition} goals={goals}
            onOpen={() => router.navigate({ pathname: '/nutrition', params: { day } })} />
          <View style={[styles.log, { borderColor: colors.line }]}>
            <View style={styles.panelHeading}>
              <Heading>Training log</Heading>
              <Button label="View all" icon="next" accessibilityLabel="View workouts" quiet
                onPress={() => router.navigate({ pathname: '/history', params: { day } })} />
            </View>
            {failed ? <><Copy alert>Your workout data couldn’t open.</Copy><Button label="Retry" onPress={refresh} /></> :
              data?.day !== day ? <Copy>Opening your training log…</Copy> : <>
                {entries.length > 0 ? <Copy>{entries.length} finished workouts · {sets} saved sets</Copy> :
                  !data.active && <Copy>No workout logged for this day.</Copy>}
                {data.active && <Copy>{data.active.day === day ? 'Your workout is in progress.' :
                  'Open draft from ' + displayDay(data.active.day) + '.'}</Copy>}
                {entries.map(workout => <WorkoutCard key={workout.id} day={displayDay(workout.day)}
                  exerciseCount={workout.exerciseCount} setCount={workout.setCount}
                  onPress={() => router.navigate({ pathname: '/workout', params: { id: workout.id } })} />)}
              </>}
          </View>
        </View>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  session: { paddingBottom: 2 },
  sessionTitle: { width: '100%', textAlign: 'center', fontFamily: 'ManropeSemiBold', fontSize: 28, lineHeight: 36, letterSpacing: -0.7 },
  sessionAction: { minHeight: 50, borderBottomWidth: 1, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sessionActionLabel: { fontFamily: 'ManropeBold', fontSize: 22, flex: 1 },
  log: { gap: 12, borderTopWidth: 1, paddingTop: 12 },
  dashboard: { minWidth: 0, gap: 14 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 20 },
  column: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
  stacked: { flexDirection: 'column' },
  source: { fontSize: 12, textAlign: 'right', marginTop: -6 },
  panelHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

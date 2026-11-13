import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { JournalHeader, useJournalDay, useWorkoutAction } from '../src/journal';
import { Button, Card, Copy, Heading, IconBadge, Page, WorkoutCard, useLocalData, usePalette } from '../src/ui';
import { dayDate, type WorkoutSummary } from '../src/workout-model';
import { activeWorkoutId, completedWorkouts, displayDay, localDay } from '../src/workouts';
import { Routines } from '../src/routines';
import { ExerciseHistory } from '../src/exercise-history';

function readTraining() {
  return { workouts: completedWorkouts(), active: activeWorkoutId() };
}

export default function History() {
  const router = useRouter();
  const colors = usePalette();
  const { day, selectDay } = useJournalDay();
  const { data, failed, refresh } = useLocalData(readTraining);
  const [section, setSection] = useState<'History' | 'Trends' | 'Routines'>('History');
  const [selectedDayOnly, setSelectedDayOnly] = useState(false);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  const workouts = data?.workouts.filter(workout => !selectedDayOnly || workout.day === day);
  const totalSets = data?.workouts.reduce((sum, workout) => sum + workout.setCount, 0) ?? 0;
  return (
    <Page tab="history" day={day} action={action}>
      <JournalHeader title="Training Journal" day={day}
        onSelectDay={selected => { selectDay(selected); setSelectedDayOnly(true); }} />
      {data && !failed ? <View style={[styles.summary, { borderColor: colors.line }]}>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: colors.text }]}>{data.workouts.length}</Text><Text style={[styles.summaryLabel, { color: colors.muted }]}>Workouts Logged</Text></View>
        <View style={[styles.summaryItem, { borderLeftWidth: 1, borderColor: colors.line, paddingLeft: 14 }]}><Text style={[styles.summaryValue, { color: colors.text }]}>{totalSets}</Text><Text style={[styles.summaryLabel, { color: colors.muted }]}>Sets Recorded</Text></View>
      </View> : null}
      <View style={[styles.tabs, { backgroundColor: colors.surface }]}>
        {(['History', 'Trends', 'Routines'] as const).map(label => <View key={label} style={styles.tab}>
          <Button label={label} labelSize={13} quiet compact selected={section === label} onPress={() => setSection(label)} />
        </View>)}
      </View>
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      {failed ? <><Copy alert>Your workout history couldn’t open.</Copy><Button label="Retry" onPress={refresh} /></> :
        !data ? <Copy>Opening your workouts…</Copy> :
        section === 'Routines' ? <Routines day={day} active={Boolean(data.active)} unavailable={failed} /> :
        section === 'Trends' ? <><WeeklyTrends workouts={data.workouts} /><ExerciseHistory day={day} /></> : <>
          <View style={styles.filter}>
            <Heading>Saved workouts</Heading>
            <Button label={selectedDayOnly ? 'Show all dates' : 'Filter to selected day'}
              quiet onPress={() => setSelectedDayOnly(!selectedDayOnly)} />
          </View>
          {workouts?.length ? workouts.map(workout => (
          <WorkoutCard key={workout.id} day={displayDay(workout.day)} exerciseCount={workout.exerciseCount}
            setCount={workout.setCount} onPress={() => router.navigate({ pathname: '/workout', params: { id: workout.id } })} />
        )) : <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <IconBadge name="workouts" tone="purple" /><Heading>{selectedDayOnly ? 'A clear page for this date' : 'Your first session belongs here.'}</Heading>
            <Copy>{selectedDayOnly ? 'Choose another date or log a workout for this one.' : 'Start with one exercise. Your sets and sessions will build into a training history you can return to.'}</Copy>
            <Button label={action.label} primary icon={action.resume ? 'resume' : 'add'} onPress={action.onPress} disabled={action.disabled} />
          </View>}
        </>}
    </Page>
  );
}

function WeeklyTrends({ workouts }: { workouts: WorkoutSummary[] }) {
  const colors = usePalette();
  const now = new Date();
  const today = localDay(now);
  function daysAgo(days: number) {
    const date = dayDate(today);
    date.setDate(date.getDate() - days);
    return localDay(date);
  }
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const start = daysAgo(27 - index * 7);
    const end = daysAgo(21 - index * 7);
    const logs = workouts.filter(workout => workout.day >= start && workout.day <= end);
    return { start, count: logs.length, sets: logs.reduce((sum, workout) => sum + workout.setCount, 0) };
  });
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  const sets = weeks.reduce((sum, week) => sum + week.sets, 0);
  const peak = Math.max(1, ...weeks.map(week => week.count));
  const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  return (
    <Card>
      <Heading>Last four weeks</Heading>
      <Copy>{total} {total === 1 ? 'workout' : 'workouts'} · {sets} {sets === 1 ? 'set' : 'sets'}</Copy>
      {weeks.map(week => {
        const label = dateLabel.format(dayDate(week.start));
        return (
          <View key={week.start} accessible accessibilityLabel={'Week of ' + label + ', ' + week.count + ' workouts'} style={styles.trendRow}>
            <Text style={{ color: colors.muted, fontFamily: 'DMSans' }}>{label}</Text>
            <View style={[styles.track, { backgroundColor: colors.soft }]}>
              <View style={[styles.fill, { backgroundColor: colors.purple, width: `${week.count / peak * 100}%` }]} />
            </View>
            <Text style={{ color: colors.text, fontFamily: 'DMSansBold' }}>{week.count}</Text>
          </View>
        );
      })}
      <Copy>{total ? 'Workouts grouped by the dates you logged them for.' : 'Finish a workout to see it here.'}</Copy>
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1 },
  summaryItem: { flex: 1, gap: 4, alignItems: 'center' },
  summaryValue: { fontSize: 32, fontFamily: 'DMSansSemiBold', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  summaryLabel: { fontSize: 12, lineHeight: 18, fontFamily: 'DMSans', textAlign: 'center' },
  empty: { paddingVertical: 18, gap: 14, borderTopWidth: 1 },
  tabs: { flexDirection: 'row', gap: 2, padding: 2, borderRadius: 14, borderCurve: 'continuous' },
  tab: { flex: 1 },
  filter: { alignItems: 'center', gap: 5 },
  trendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  track: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7 },
});

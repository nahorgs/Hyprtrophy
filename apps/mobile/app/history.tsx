import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { JournalHeader, useJournalDay, useWorkoutAction } from '../src/journal';
import { Button, Card, Copy, Heading, IconBadge, Page, WorkoutCard, useLocalData, usePalette } from '../src/ui';
import { dayDate } from '../src/workout-model';
import { activeWorkoutId, completedWorkoutCount, completedWorkouts, trainingStats, displayDay } from '../src/workouts';
import type { TrainingStats } from '../src/history-model';
import { Routines } from '../src/routines';
import { ExerciseHistory } from '../src/exercise-history';

export default function History() {
  const router = useRouter();
  const colors = usePalette();
  const { day, selectDay } = useJournalDay();
  const [section, setSection] = useState<'History' | 'Trends' | 'Routines'>('History');
  const [selectedDayOnly, setSelectedDayOnly] = useState(false);
  const [page, setPage] = useState(0);
  const readTraining = useCallback(() => ({ day, page, filtered: selectedDayOnly,
    workouts: completedWorkouts(selectedDayOnly ? day : undefined, { offset: page * 20, limit: 20 }),
    matching: completedWorkoutCount(selectedDayOnly ? day : undefined), stats: trainingStats(day), active: activeWorkoutId(),
  }), [day, selectedDayOnly, page]);
  const result = useLocalData(readTraining);
  const { failed, refresh } = result;
  const data = !failed && result.data?.day === day && result.data.page === page && result.data.filtered === selectedDayOnly ? result.data : undefined;
  useEffect(() => {
    if (data && page > 0 && page * 20 >= data.matching) setPage(Math.max(0, Math.ceil(data.matching / 20) - 1));
  }, [data, page]);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  const workouts = data?.workouts;
  const totalSets = data?.stats.sets ?? 0;
  return (
    <Page tab="history" day={day} action={action}>
      <JournalHeader title="Training Journal" day={day}
        onSelectDay={selected => { selectDay(selected); setSelectedDayOnly(true); setPage(0); }} />
      {data && !failed ? <View style={[styles.summary, { borderColor: colors.line }]}>
        <View style={styles.summaryItem}><Text style={[styles.summaryValue, { color: colors.text }]}>{data.stats.workouts}</Text><Text style={[styles.summaryLabel, { color: colors.muted }]}>Workouts Logged</Text></View>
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
        section === 'Trends' ? <><WeeklyTrends stats={data.stats} day={day} /><ExerciseHistory day={day} /></> : <>
          <View style={styles.filter}>
            <Heading>Saved workouts</Heading>
            <Button label={selectedDayOnly ? 'Show all dates' : 'Filter to selected day'}
              quiet onPress={() => { setSelectedDayOnly(!selectedDayOnly); setPage(0); }} />
          </View>
          {workouts?.length ? workouts.map(workout => (
          <WorkoutCard key={workout.id} day={displayDay(workout.day)} exerciseCount={workout.exerciseCount}
            setCount={workout.setCount} onPress={() => router.navigate({ pathname: '/workout', params: { id: workout.id } })} />
        )) : <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <IconBadge name="workouts" tone="purple" /><Heading>{selectedDayOnly ? 'A clear page for this date' : 'Your first session belongs here.'}</Heading>
            <Copy>{selectedDayOnly ? 'Choose another date or log a workout for this one.' : 'Start with one exercise. Your sets and sessions will build into a training history you can return to.'}</Copy>
            <Button label={action.label} primary icon={action.resume ? 'resume' : 'add'} onPress={action.onPress} disabled={action.disabled} />
          </View>}
          {data.matching > 20 || page > 0 ? <View style={styles.filter}>
            <Copy status>Page {page + 1} of {Math.max(1, Math.ceil(data.matching / 20))}</Copy>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Previous workouts" disabled={page === 0} onPress={() => setPage(value => value - 1)} />
              <Button label="Next workouts" disabled={(page + 1) * 20 >= data.matching} onPress={() => setPage(value => value + 1)} />
            </View>
          </View> : null}
        </>}
    </Page>
  );
}

function WeeklyTrends({ stats, day }: { stats: TrainingStats; day: string }) {
  const colors = usePalette();
  const weeks = stats.weeks;
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  const sets = weeks.reduce((sum, week) => sum + week.sets, 0);
  const peak = Math.max(1, ...weeks.map(week => week.count));
  const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  return (
    <Card>
      <Heading>Last four weeks</Heading>
      <Copy>{displayDay(weeks[0].start)} – {displayDay(day)}</Copy>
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

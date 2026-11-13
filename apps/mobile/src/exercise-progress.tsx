import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Copy, Heading, useLocalData, usePalette } from './ui';
import { displayDay, exerciseProgress, readWeightUnit } from './workouts';
import type { ProgressDays, ProgressTotals } from './exercise-progress-model';
import type { WeightUnit } from './workout-model';
import { labelCase } from './label-case';

function amount(grams: number, unit: WeightUnit) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: unit === 'kg' ? 3 : 4 })
    .format(grams / (unit === 'kg' ? 1000 : 453.59237));
}
function volume(totals: ProgressTotals, unit: WeightUnit) {
  return totals.recordedVolumeGrams === null ? (totals.recordedLoadSets ? 'Not available' : 'Not recorded') :
    amount(totals.recordedVolumeGrams, unit) + ' ' + unit + ' × reps';
}
function Value({ label, value }: { label: string; value: string }) {
  const colors = usePalette();
  return <View style={styles.valueRow}>
    <Text style={[styles.label, { color: colors.muted }]}>{labelCase(label)}</Text>
    <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
  </View>;
}

export function ExerciseProgressSummary({ name, day }: { name: string; day: string }) {
  const [days, setDays] = useState<ProgressDays>(28);
  const read = useCallback(() => ({ summary: exerciseProgress(name, day, days), unit: readWeightUnit() }), [name, day, days]);
  const { data, failed, refresh } = useLocalData(read);
  // useLocalData retains previous reads; never relabel them as a newly selected range.
  const current = data?.summary.name === name && data.summary.endDay === day && data.summary.days === days ? data : undefined;
  return <View style={styles.section}>
    <Heading>Exercise progress</Heading>
    <View style={styles.actions}>
      {([28, 84] as const).map(value => <Button key={value} label={value + ' days'} quiet selected={days === value}
        accessibilityLabel={value + ' days, progress range, ' + name} onPress={() => setDays(value)} />)}
    </View>
    <Copy>Through {displayDay(day)}. Only completed workouts with this exact saved exercise name are included.</Copy>
    {failed ? <><Copy alert>Progress or your weight unit couldn’t load. Saved workouts are unchanged. Try again or choose a shorter range.</Copy>
      <Button label="Retry exercise progress" quiet onPress={refresh} /></> :
      current === undefined ? <Copy>Opening exercise progress…</Copy> : <>
        <Copy>{displayDay(current.summary.startDay)} – {displayDay(current.summary.endDay)}</Copy>
        {current.summary.totals.sets === 0 ? <Copy>No saved sets for this exercise in this range. Choose another range or workout date.</Copy> : <>
          <Value label="Workouts" value={String(current.summary.totals.workouts)} />
          <Value label="Saved sets" value={String(current.summary.totals.sets)} />
          <Value label="Recorded reps" value={current.summary.totals.totalReps === null ? 'Not available' : new Intl.NumberFormat().format(current.summary.totals.totalReps)} />
          <Value label="Highest logged load" value={current.summary.totals.highestLoadGrams === null ? 'Not recorded' : amount(current.summary.totals.highestLoadGrams, current.unit) + ' ' + current.unit} />
          <Value label="Recorded volume" value={volume(current.summary.totals, current.unit)} />
          <Copy>{current.summary.totals.recordedLoadSets} of {current.summary.totals.sets} sets have a recorded load. Volume adds reps × entered load for those sets; missing loads are excluded.</Copy>
          {current.summary.totals.totalReps === null || (current.summary.totals.recordedLoadSets > 0 && current.summary.totals.recordedVolumeGrams === null) ?
            <Copy>A total exceeds safe calculation limits and is shown as Not available.</Copy> : null}
        </>}
        <Heading>Weekly breakdown</Heading>
        <Copy>Seven-day periods. The final period ends on the selected date. Source: your saved sets.</Copy>
        {current.summary.weeks.map(week => <View key={week.startDay} style={styles.week}>
          <Copy>{displayDay(week.startDay)} – {displayDay(week.endDay)}</Copy>
          <Copy>{week.sets ? week.workouts + (week.workouts === 1 ? ' workout' : ' workouts') + ' · ' + week.sets + (week.sets === 1 ? ' set' : ' sets') : 'No saved sets'}</Copy>
          {week.sets > 0 ? <>
            <Copy>Recorded volume: {volume(week, current.unit)}.</Copy>
            <Copy>Load coverage: {week.recordedLoadSets} of {week.sets} sets.</Copy>
          </> : null}
        </View>)}
      </>}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10, paddingVertical: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  valueRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, rowGap: 4, minHeight: 32 },
  label: { fontFamily: 'DMSans', fontSize: 13, flexShrink: 1 },
  value: { fontFamily: 'DMSansSemiBold', fontSize: 16, flexShrink: 1, fontVariant: ['tabular-nums'] },
  week: { gap: 4, paddingVertical: 6 },
});

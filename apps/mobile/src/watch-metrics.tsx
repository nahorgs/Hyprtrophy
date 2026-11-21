import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { HealthSnapshot, WatchDetails, WatchDetailKey, WatchMetrics } from './health-import-model';
import { Button, Card, Copy, Heading, usePalette } from './ui';

const metrics: { key: keyof WatchMetrics; label: string; unit: string; description: string }[] = [
  { key: 'heartRateBpm', label: 'Heart rate', unit: 'BPM', description: 'Latest reading on this date' },
  { key: 'restingHeartRateBpm', label: 'Resting heart rate', unit: 'BPM', description: 'Latest daily resting value' },
  { key: 'walkingHeartRateBpm', label: 'Walking heart rate average', unit: 'BPM', description: 'Latest daily walking average' },
  { key: 'hrvMs', label: 'Heart rate variability', unit: 'ms', description: 'Latest SDNN reading' },
  { key: 'sleepMinutes', label: 'Sleep', unit: 'min', description: 'Asleep time ending on this date' },
  { key: 'standMinutes', label: 'Stand time', unit: 'min', description: 'Standing duration, not stand hours' },
  { key: 'exerciseMinutes', label: 'Exercise time', unit: 'min', description: 'Apple Health exercise minutes, separate from logged workouts' },
  { key: 'flightsClimbed', label: 'Flights climbed', unit: 'flights', description: 'Daily total' },
  { key: 'oxygenPercent', label: 'Blood oxygen', unit: '%', description: 'Latest reading on this date' },
];
const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

export function WatchMetricsPanel({ day, watch, details, history, checkedAt }: {
  day: string; watch?: WatchMetrics; details?: WatchDetails; history: HealthSnapshot[]; checkedAt?: string;
}) {
  const colors = usePalette();
  const [range, setRange] = useState<7 | 30 | 90>(7);
  const end = new Date(day + 'T12:00:00');
  const first = new Date(end.getFullYear(), end.getMonth(), end.getDate() - range + 1, 12);
  const cutoff = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(first.getDate()).padStart(2, '0')}`;
  const rows = history.filter(row => row.day >= cutoff && row.day <= day);
  return <View style={styles.section}>
    <Heading>Apple Health insights</Heading>
    <Copy>Saved on this device for this account. Values may come from Apple Watch, another device, or manual entries in Apple Health.</Copy>
    {checkedAt ? <Copy>Last checked for this date: {new Date(checkedAt).toLocaleString()}</Copy> : null}
    <View style={styles.ranges}>
      {([7, 30, 90] as const).map(days => <Button key={days} label={`${days} days`} selected={range === days}
        compact onPress={() => setRange(days)} />)}
    </View>
    {!watch || !Object.keys(watch).length ? <Card><Copy>No heart, sleep or Watch related readings imported for this date. Saved history may still appear below.</Copy></Card> : null}
    {metrics.filter(metric => watch?.[metric.key] !== undefined || history.some(row => row.watch[metric.key] !== undefined)).map(metric => {
      const value = watch?.[metric.key];
      const detail = details?.[metric.key as WatchDetailKey];
      const values = rows.map(row => row.watch[metric.key]).filter((item): item is number => typeof item === 'number');
      const average = values.length ? values.reduce((sum, item) => sum + item, 0) / values.length : undefined;
      return <Card key={metric.key}>
        <View accessible accessibilityLabel={`${metric.label}, ${value === undefined ? 'no reading for this date' : `${format.format(value)} ${metric.unit}`}. ${metric.description}. ${average === undefined ? '' : `Average of imported days in the last ${range} days, ${format.format(average)} ${metric.unit}, ${values.length} of ${range} days.`}`}>
          <Text style={[styles.label, { color: colors.accent }]}>{metric.label}</Text>
          <Text style={[styles.value, { color: colors.text }]}>{value === undefined ? 'No reading' : format.format(value)} {value === undefined ? null : <Text style={styles.unit}>{metric.unit}</Text>}</Text>
          <Copy>{metric.description}</Copy>
          {detail ? <Copy>Observed {new Date(detail.observedAt).toLocaleString()}{detail.sourceName ? ` · ${detail.sourceName}` : ''}</Copy> : null}
          {average !== undefined ? <Copy>{range}-day imported-day average: {format.format(average)} {metric.unit} · {values.length}/{range} days</Copy> : null}
        </View>
      </Card>;
    })}
    <Copy>Trends are descriptive only. Missing days are excluded; these readings are not a medical assessment.</Copy>
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 12, paddingBottom: 24 },
  ranges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { fontFamily: 'DMSansBold', fontSize: 15 },
  value: { fontFamily: 'DMSansBold', fontSize: 28, marginTop: 8 },
  unit: { fontFamily: 'DMSans', fontSize: 15 },
});

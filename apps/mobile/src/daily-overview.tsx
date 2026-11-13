import { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Icon } from './icon';
import { usePalette } from './ui';
import { SourceDetails, type ImportedDailyMetrics, type ActivityDetail } from './imported-metrics';
import type { DailyGoals } from './health-model';
import { DistancePreferenceError, useDistanceReading } from './distance';
import { GlassSheen, useGlass } from './glass';
import { GoalRing } from './metric-visuals';

const number = new Intl.NumberFormat();
const valid = (value?: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const amount = (value?: number) => valid(value) ? number.format(value) : '—';

export function DailyOverview({ activity, goals, onOpen }: {
  activity?: ImportedDailyMetrics['activity']; goals?: DailyGoals; onOpen: (metric: ActivityDetail) => void;
}) {
  const colors = usePalette();
  const glass = useGlass();
  const distance = useDistanceReading(activity?.distanceMeters);
  const { fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState<string>();
  const energy = activity?.activeCalories;
  const target = valid(goals?.activeCalories) && goals.activeCalories > 0 ? goals.activeCalories : undefined;
  const remainder = valid(energy) && target ? target - energy : undefined;
  const focus = (key: string) => focused === key ? { outlineWidth: 2, outlineStyle: 'solid' as const, outlineColor: colors.accent, outlineOffset: 3 } : {};
  return <View style={styles.section}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Energy Burned, ' + (valid(energy) ? amount(energy) + ' kcal' : 'No data') +
      (target ? ', goal ' + target + ' kcal' : ', no daily goal set') + '. View activity and interval values.'}
      onPress={() => onOpen('calories')} onFocus={() => setFocused('energy')} onBlur={() => setFocused(undefined)}
      style={({ pressed }) => [styles.energy, glass, pressed && { backgroundColor: colors.hover }, focus('energy')]}>
      <GlassSheen radius={32} />
      <View style={styles.heroTop}>
        <View style={styles.grow}>
          <Text style={[styles.heroLabel, { color: colors.muted }]}>Energy Burned</Text>
          <View style={styles.valueRow}><Text style={[styles.heroValue, { color: colors.text }]}>{amount(energy)}</Text>
            <Text style={[styles.heroUnit, { color: colors.text }]}>{valid(energy) ? 'kcal' : ''}</Text></View>
        </View>
        <View style={[styles.disclosure, { backgroundColor: colors.text === '#FFFFFF' ? '#FFFFFF12' : '#FFFFFF65', borderColor: glass.borderColor }]}>
          <Icon name="next" size={26} color={colors.text} />
        </View>
      </View>
      <IntervalTrace values={activity?.caloriesByInterval} color={colors.energy} />
      <View style={styles.goalRow}>
        <Text style={[styles.goal, { color: colors.muted }]}>{target ? amount(target) + ' kcal goal' : 'No daily goal set'}</Text>
        {remainder !== undefined && <Text style={[styles.goal, { color: colors.energy }]}>{amount(Math.abs(remainder)) + (remainder >= 0 ? ' kcal to go' : ' kcal above goal')}</Text>}
      </View>
    </Pressable>
    <View style={[styles.strip, glass, fontScale > 1.3 && { flexDirection: 'column' }]}>
      <GlassSheen radius={28} />
      <Pressable accessibilityRole="button" accessibilityLabel={'Steps, ' + (valid(activity?.steps) ? amount(activity.steps) : 'No data') + ', ' + distance.spoken +
        (valid(goals?.steps) && goals.steps > 0 ? ', goal ' + goals.steps : ', no daily goal set')}
        onPress={() => onOpen('steps')} onFocus={() => setFocused('steps')} onBlur={() => setFocused(undefined)} style={[styles.summary, focus('steps')]}>
        <View style={styles.metricLabel}><Icon name="steps" color={colors.movement} size={18} /><Text style={[styles.smallLabel, { color: colors.muted }]}>Steps</Text></View>
        <GoalRing value={activity?.steps} goal={goals?.steps} color={colors.movement} size={68} />
        <Text style={[styles.summaryValue, { color: colors.text }]}>{amount(activity?.steps)}</Text>
        <Text style={[styles.caption, { color: colors.muted }]}>{distance.text}</Text>
        <Text style={[styles.caption, { color: colors.muted }]}>{valid(goals?.steps) && goals.steps > 0 ? amount(goals.steps) + ' step goal' : 'No daily goal set'}</Text>
      </Pressable>
      <View style={[styles.divider, { backgroundColor: colors.line }, fontScale > 1.3 && { width: '100%', height: 1, marginVertical: 0 }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={'Training Time, ' + (valid(activity?.workoutMinutes) ? amount(activity.workoutMinutes) + ' minutes' : 'No data') +
        (valid(goals?.workoutMinutes) && goals.workoutMinutes > 0 ? ', goal ' + goals.workoutMinutes + ' minutes' : ', no daily goal set')}
        onPress={() => onOpen('time')} onFocus={() => setFocused('time')} onBlur={() => setFocused(undefined)} style={[styles.summary, focus('time')]}>
        <View style={styles.metricLabel}><Icon name="clock" color={colors.training} size={18} /><Text style={[styles.smallLabel, { color: colors.muted }]}>Training Time</Text></View>
        <GoalRing value={activity?.workoutMinutes} goal={goals?.workoutMinutes} color={colors.training} size={68} />
        <View style={styles.valueRow}><Text style={[styles.summaryValue, { color: colors.text }]}>{amount(activity?.workoutMinutes)}</Text>
          {valid(activity?.workoutMinutes) && <Text style={[styles.caption, { color: colors.muted }]}>min</Text>}</View>
        <Text style={[styles.caption, { color: colors.muted }]}>{valid(goals?.workoutMinutes) && goals.workoutMinutes > 0 ? amount(goals.workoutMinutes) + ' min goal' : 'No daily goal set'}</Text>
      </Pressable>
    </View>
    <DistancePreferenceError failed={distance.failed} refresh={distance.refresh} />
    <SourceDetails source={activity?.source} />
  </View>;
}

function IntervalTrace({ values, color }: { values?: number[]; color: string }) {
  const colors = usePalette();
  const id = 'trace' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const samples = Array.isArray(values) && values.length > 1 && values.length <= 48 && Array.from(values).every(valid) ? values : [];
  const peak = Math.max(1, ...samples);
  const points = samples.map((value, index) => [8 + index / (samples.length - 1) * 304, 92 - value / peak * 72]);
  const line = points.map(([x, y], index) => (index ? 'L' : 'M') + x + ',' + y).join(' ');
  return <View style={styles.trace}>
    {samples.length ? <>
      <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height={112} viewBox="0 0 320 112" preserveAspectRatio="none">
          <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity="0.20" /><Stop offset="1" stopColor={color} stopOpacity="0" /></LinearGradient></Defs>
          <Path d={line + ' L312,106 L8,106 Z'} fill={'url(#' + id + ')'} />
          <Path d={line} stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="4.5" fill={color} stroke={colors.card} strokeWidth="2" />
          {Array.from({ length: 41 }, (_, index) => <Line key={index} x1={8 + index * 7.6} x2={8 + index * 7.6} y1="106" y2={index % 5 ? 110 : 112} stroke={colors.edge} strokeOpacity="0.5" />)}
        </Svg>
      </View>
      <View style={styles.axis}><Text style={[styles.axisText, { color: colors.muted }]}>{samples.length === 12 ? '12 AM' : 'First interval'}</Text>
        <Text style={[styles.axisText, { color: colors.muted }]}>{samples.length === 12 ? '12 PM' : 'Intervals'}</Text>
        <Text style={[styles.axisText, { color: colors.muted }]}>{samples.length === 12 ? '12 AM' : 'Latest'}</Text></View>
    </> : <View style={styles.noTrace}><Text style={[styles.caption, { color: colors.muted }]}>No interval readings for this date.</Text></View>}
  </View>;
}

const styles = StyleSheet.create({
  section: { minWidth: 0, gap: 14, flex: 1 },
  energy: { minWidth: 0, padding: 24, borderRadius: 32, borderCurve: 'continuous', gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  heroLabel: { fontFamily: 'DMSans', fontSize: 18, lineHeight: 26 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  heroValue: { fontFamily: 'DMSansSemiBold', fontSize: 56, lineHeight: 68, letterSpacing: -1.8, fontVariant: ['tabular-nums'] },
  heroUnit: { fontFamily: 'DMSans', fontSize: 23 },
  disclosure: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  trace: { minWidth: 0, gap: 10 },
  noTrace: { minHeight: 112, justifyContent: 'center' },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { fontFamily: 'DMSans', fontSize: 10 },
  goalRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  goal: { fontFamily: 'DMSans', fontSize: 12, lineHeight: 18 },
  strip: { flexDirection: 'row', borderRadius: 28, borderCurve: 'continuous' },
  summary: { flex: 1, minWidth: 0, minHeight: 200, padding: 16, gap: 7, borderRadius: 24, alignItems: 'center' },
  metricLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 6 },
  smallLabel: { fontFamily: 'DMSans', fontSize: 12 },
  summaryValue: { fontFamily: 'DMSansSemiBold', fontSize: 30, lineHeight: 39, letterSpacing: -0.7, fontVariant: ['tabular-nums'] },
  caption: { fontFamily: 'DMSans', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  divider: { width: 1, marginVertical: 22 },
});

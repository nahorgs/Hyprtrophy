import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './icon';
import { Heading, usePalette } from './ui';
import { SourceDetails, type ImportedDailyMetrics, type ActivityDetail } from './imported-metrics';
import type { DailyGoals } from './health-model';
import { GoalProgress } from './goal-progress';

export function DailyOverview({ activity, goals, onOpen }: {
  activity?: ImportedDailyMetrics['activity']; goals?: DailyGoals; onOpen: (metric: ActivityDetail) => void;
}) {
  const colors = usePalette();
  return <View style={styles.section}>
    <Heading prominent>Activity summary</Heading>
    <Metric label="Active energy" value={activity?.activeCalories} goal={goals?.activeCalories} unit="kcal" icon="flame" color={colors.energy} onPress={() => onOpen('calories')} />
    <View style={[styles.pair, { borderColor: colors.line }]}>
      <Metric label="Steps" value={activity?.steps} goal={goals?.steps} unit="steps" icon="steps" color={colors.movement} onPress={() => onOpen('steps')} />
      <View style={{ width: 1, backgroundColor: colors.line }} />
      <Metric label="Training time" value={activity?.workoutMinutes} unit="min" icon="clock" color={colors.training} onPress={() => onOpen('time')} />
    </View>
    <SourceDetails source={activity?.source} />
  </View>;
}

function Metric({ label, value, goal, unit, icon, color, onPress }: {
  label: string; value?: number; goal?: number; unit: string; icon: IconName; color: string; onPress: () => void;
}) {
  const colors = usePalette();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const valid = typeof value === 'number' && Number.isFinite(value) && value >= 0;
  const target = typeof goal === 'number' && Number.isFinite(goal) && goal > 0 ? goal : undefined;
  const formatted = valid ? new Intl.NumberFormat().format(value) : '\u2014';
  return <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + (valid ? formatted + ' ' + unit : 'No data') + (target ? ', goal ' + target : '')}
    onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
    style={({ pressed }) => [styles.metric, { backgroundColor: pressed || hovered ? colors.soft : 'transparent' },
      focused && { outlineWidth: 2, outlineStyle: 'solid', outlineColor: colors.accent }]}>
    <View style={styles.labelRow}><Icon name={icon} size={21} color={color} /><Text style={[styles.label, { color }]}>{label}</Text>
      <View style={{ marginLeft: 'auto' }}><Icon name="next" color={colors.muted} size={17} /></View></View>
    <View style={styles.valueRow}><Text style={[styles.value, { color: colors.text }]}>{formatted}</Text>
      <Text style={[styles.unit, { color: colors.muted }]}>{valid ? unit : ''}</Text></View>
    {target ? <View style={styles.goalRow}>
      <GoalProgress value={value} goal={target} color={color} />
      <Text style={[styles.goal, { color: colors.muted }]}>{new Intl.NumberFormat().format(target)} {unit} goal{valid ? ' · ' + Math.floor(value / target * 100) + '%' : ''}</Text>
    </View> : <Text style={[styles.goal, { color: colors.muted }]}>View sessions</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  section: { gap: 8 }, metric: { flex: 1, minWidth: 0, paddingVertical: 6, gap: 3 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  label: { fontFamily: 'Manrope', fontSize: 13 },
  pair: { flexDirection: 'row', gap: 16, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 8 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  value: { fontFamily: 'ManropeSemiBold', fontSize: 30, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: 'Manrope', fontSize: 13 },
  goalRow: { gap: 7, paddingTop: 5 },
  goal: { fontFamily: 'Manrope', fontSize: 12 },
});

import { StyleSheet, View } from 'react-native';
import { usePalette } from './ui';

/** Visual goal fill. The owning metric provides the complete spoken value. */
export function GoalProgress({ value, goal, color }: { value?: number; goal?: number; color: string }) {
  const colors = usePalette();
  const valid = typeof value === 'number' && Number.isFinite(value) && value >= 0;
  const target = typeof goal === 'number' && Number.isFinite(goal) && goal > 0;
  const fill = valid && target ? Math.min(100, value / goal * 100) : 0;
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[styles.track, { backgroundColor: colors.track }]}>
    <View style={[styles.fill, { width: `${fill}%`, backgroundColor: color }]} />
  </View>;
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: 'hidden', width: '100%' },
  fill: { height: '100%', borderRadius: 4 },
});

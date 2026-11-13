import { View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { usePalette } from './ui';

/** Redundant visual summaries. The parent control owns the spoken values. */
export function GoalRing({ value, goal, color, size = 64 }: { value?: number; goal?: number; color: string; size?: number }) {
  const colors = usePalette();
  const progress = typeof value === 'number' && Number.isFinite(value) && value >= 0 &&
    typeof goal === 'number' && Number.isFinite(goal) && goal > 0 ? Math.min(1, value / goal) : 0;
  const circumference = 2 * Math.PI * 25;
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx="32" cy="32" r="25" stroke={colors.track} strokeWidth="7" fill="none" />
      {progress > 0 && <Circle cx="32" cy="32" r="25" stroke={color} strokeWidth="7" fill="none"
        strokeDasharray={`${circumference * progress} ${circumference}`} strokeLinecap="round" transform="rotate(-90 32 32)" />}
    </Svg>
  </View>;
}

export function IntervalBars({ values, color }: { values?: number[]; color: string }) {
  const colors = usePalette();
  // Never invent a history when a reading has no intervals. Bound work at the display boundary.
  const samples = values?.length && values.length <= 48 && values.every(value => Number.isFinite(value) && value >= 0) ? values : [];
  const peak = Math.max(1, ...samples);
  const width = 108;
  const step = width / Math.max(1, samples.length);
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    <Svg width={108} height={54} viewBox="0 0 108 54">
      <Line x1="0" y1="53" x2="108" y2="53" stroke={colors.track} />
      {samples.map((value, index) => <Rect key={index} x={index * step + 1} y={51 - value / peak * 46}
        width={Math.max(1, step - 3)} height={value / peak * 46} rx="2"
        fill={index === samples.length - 1 ? color : colors.edge} />)}
    </Svg>
  </View>;
}

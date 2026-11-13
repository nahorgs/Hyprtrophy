import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { nutrientPaths } from './nutrient-icons';

const symbols = {
  today: { ios: 'square.grid.2x2', android: 'dashboard' },
  activity: { ios: 'waveform.path', android: 'show_chart' },
  nutrition: { ios: 'fork.knife', android: 'restaurant' },
  workouts: { ios: 'dumbbell', android: 'fitness_center' },
  add: { ios: 'plus', android: 'add' },
  resume: { ios: 'play.fill', android: 'play_arrow' },
  calendar: { ios: 'calendar', android: 'calendar_today' },
  next: { ios: 'chevron.right', android: 'chevron_right' },
  steps: { ios: 'figure.walk', android: 'directions_walk' },
  flame: { ios: 'flame', android: 'local_fire_department' },
  energy: { ios: 'bolt', android: 'bolt' },
  clock: { ios: 'clock', android: 'schedule' },
  protein: { ios: 'bolt', android: 'bolt' },
  carbs: { ios: 'leaf', android: 'eco' },
  fat: { ios: 'drop', android: 'water_drop' },
  target: { ios: 'scope', android: 'adjust' },
  edit: { ios: 'pencil', android: 'edit' },
  check: { ios: 'checkmark', android: 'check' },
  back: { ios: 'chevron.left', android: 'chevron_left' },
  chart: { ios: 'chart.bar', android: 'bar_chart' },
  close: { ios: 'xmark', android: 'close' },
  settings: { ios: 'gearshape', android: 'settings' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  moon: { ios: 'moon', android: 'dark_mode' },
  system: { ios: 'iphone', android: 'settings_brightness' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

export function Icon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {name in nutrientPaths ? <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={nutrientPaths[name as keyof typeof nutrientPaths]} fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg> :
      <SymbolView name={symbols[name]} tintColor={color} size={size} />}
  </View>;
}

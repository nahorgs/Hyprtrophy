import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { greetingPeriod } from './profile-model';
import { useTheme } from './theme';

const paths = {
  morning: 'M2 19h20 M4 22h16 M6 19a6 6 0 0 1 12 0 M12 10V4 M9 7l3-3 3 3 M3.5 10l2 2 M20.5 10l-2 2',
  afternoon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  evening: 'M20.5 13A9 9 0 1 1 11 3a7 7 0 0 0 9.5 10z',
};

export function GreetingSymbol({ hour }: { hour: number }) {
  const dark = useTheme().scheme === 'dark';
  const period = greetingPeriod(hour);
  const colors = dark ? { morning: '#F7B955', afternoon: '#FFD166', evening: '#B7C8FF' } :
    { morning: '#A86400', afternoon: '#9D6500', evening: '#5067A8' };
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexShrink: 0 }}>
    <Svg width={30} height={30} viewBox="0 0 24 24"><Path d={paths[period]} stroke={colors[period]} fill="none" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" /></Svg>
  </View>;
}

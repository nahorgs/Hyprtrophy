import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from './theme';

export function AmbientSurface() {
  const dark = useTheme().scheme === 'dark';
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 20 }]}>
    <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 400 200">
      <Defs><LinearGradient id="welcomeWash" x1="0%" y1="0%" x2="85%" y2="100%">
        <Stop offset="0" stopColor={dark ? '#392333' : '#F5E8EE'} />
        <Stop offset="0.48" stopColor={dark ? '#23131C' : '#FCF2F4'} />
        <Stop offset="1" stopColor={dark ? '#000000' : '#FFFFFF'} />
      </LinearGradient></Defs>
      <Rect width="400" height="200" fill="url(#welcomeWash)" />
    </Svg>
  </View>;
}

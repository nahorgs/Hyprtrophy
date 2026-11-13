import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from './theme';

// Content stays on a dense neutral base. Only navigation samples the backdrop;
// native uses the same tonal material without an expensive live blur layer.
export function useGlass(navigation = false): ViewStyle {
  const dark = useTheme().scheme === 'dark';
  const reduced = useReducedTransparency();
  return {
    backgroundColor: dark ? (reduced ? '#39353D' : navigation ? 'rgba(40,36,44,0.90)' : 'rgba(40,36,44,0.84)')
      : (reduced ? '#F0F0F4' : navigation ? 'rgba(242,242,247,0.78)' : 'rgba(255,255,255,0.36)'),
    borderWidth: dark ? 1 : 1.5,
    borderColor: dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.94)',
    boxShadow: reduced ? 'none' : dark
      ? 'inset 0 1px 0 rgba(255,255,255,0.10), 0 20px 44px rgba(0,0,0,0.12)'
      : 'inset 0 1px 0 rgba(255,255,255,1), 0 20px 44px rgba(42,35,53,0.10)',
    ...(Platform.OS === 'web' && !reduced ? { backdropFilter: navigation ? 'blur(28px) saturate(115%)' : 'blur(18px)' } : {}),
  } as ViewStyle;
}

export function GlassBackdrop() {
  const dark = useTheme().scheme === 'dark';
  const reduced = useReducedTransparency();
  const id = 'field' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (reduced) return null;
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id={id + 'mauve'} cx="15%" cy="32%" rx="75%" ry="65%">
          <Stop offset="0" stopColor={dark ? '#6A4D61' : '#E1DDE9'} stopOpacity={dark ? 0.62 : 0.65} />
          <Stop offset="1" stopColor={dark ? '#29272D' : '#EBECF0'} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id={id + 'wine'} cx="75%" cy="78%" rx="65%" ry="80%">
          <Stop offset="0" stopColor={dark ? '#754733' : '#E4D5D2'} stopOpacity={dark ? 0.44 : 0.38} />
          <Stop offset="1" stopColor={dark ? '#29272D' : '#EBECF0'} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="1000" height="1000" fill={'url(#' + id + 'mauve)'} />
      <Rect width="1000" height="1000" fill={'url(#' + id + 'wine)'} />
    </Svg>
  </View>;
}

function useReducedTransparency() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const query = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const sync = () => setReduced(query.matches);
      sync();
      query.addEventListener('change', sync);
      return () => query.removeEventListener('change', sync);
    }
    // Android has no equivalent event; keep the opaque material there.
    if (Platform.OS !== 'ios') return;
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then(value => {
      if (mounted) setReduced(value);
    }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduced);
    return () => { mounted = false; listener.remove(); };
  }, []);
  return reduced;
}

export function GlassSheen({ radius = 24 }: { radius?: number }) {
  const dark = useTheme().scheme === 'dark';
  const reduced = useReducedTransparency();
  const id = 'glass' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (reduced) return null;
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
    <Svg width="100%" height="100%" viewBox="0 0 400 200" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0%" y1="0%" x2="85%" y2="100%">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.08 : 0.4} />
        <Stop offset="0.5" stopColor={dark ? '#D1BDD8' : '#FFFFFF'} stopOpacity="0" />
        <Stop offset="1" stopColor={dark ? '#D1BDD8' : '#D9D5E0'} stopOpacity={dark ? 0.025 : 0.16} />
      </LinearGradient></Defs>
      <Rect width="400" height="200" fill={'url(#' + id + ')'} />
    </Svg>
  </View>;
}

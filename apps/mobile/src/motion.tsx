import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const ReducedMotion = createContext(true);
const PreviousTab = createContext<{ current: number } | null>(null);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(true);
  const previousTab = useRef(-1);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      const sync = () => setReduced(query.matches);
      sync();
      query.addEventListener('change', sync);
      return () => query.removeEventListener('change', sync);
    }
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted) setReduced(value);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return <ReducedMotion.Provider value={reduced}><PreviousTab.Provider value={previousTab}>{children}</PreviousTab.Provider></ReducedMotion.Provider>;
}

export function useReducedMotion() {
  return useContext(ReducedMotion);
}

/** Keep navigation chrome anchored while the selected journal moves into place. */
export function TabScene({ tabIndex, children }: { tabIndex?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const previousTab = useContext(PreviousTab);
  const opacity = useRef(new Animated.Value(1)).current;
  const offset = useRef(new Animated.Value(0)).current;
  useFocusEffect(useCallback(() => {
    if (tabIndex === undefined || !previousTab) return;
    const previous = previousTab.current;
    previousTab.current = tabIndex;
    opacity.stopAnimation(); offset.stopAnimation();
    if (reduced || previous < 0 || previous === tabIndex) {
      opacity.setValue(1); offset.setValue(0);
      return;
    }
    opacity.setValue(0.94);
    offset.setValue(previous < tabIndex ? 10 : -10);
    const animation = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(offset, { toValue: 0, duration: 220, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: Platform.OS !== 'web' }),
    ]);
    animation.start();
    return () => { animation.stop(); opacity.setValue(1); offset.setValue(0); };
  }, [tabIndex, previousTab, reduced, opacity, offset]));
  return <Animated.View style={{ flex: 1, minHeight: 0, opacity, transform: [{ translateX: offset }] }}>{children}</Animated.View>;
}

export function Enter({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(1));
  const played = useRef(false);
  useEffect(() => {
    if (reduced || played.current) return;
    played.current = true;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => {
      animation.stop();
      progress.setValue(1);
    };
  }, [progress, reduced]);
  return <Animated.View style={!reduced && {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }],
  }}>{children}</Animated.View>;
}

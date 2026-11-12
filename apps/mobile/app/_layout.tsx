import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { usePalette } from '../src/ui';
import { MotionProvider, useReducedMotion } from '../src/motion';
import { ThemeProvider, useTheme } from '../src/theme';
import { cleanupWorkoutExports } from '../src/workout-sharing';

export default function Layout() {
  useFonts({
    Manrope: require('../assets/fonts/ManropeRegular.ttf'),
    ManropeSemiBold: require('../assets/fonts/ManropeSemiBold.ttf'),
    ManropeBold: require('../assets/fonts/ManropeBold.ttf'),
  });
  useEffect(() => { void cleanupWorkoutExports().catch(() => { /* Retry and report through Settings on next export. */ }); }, []);
  return <ThemeProvider><MotionProvider><Navigation /></MotionProvider></ThemeProvider>;
}

function Navigation() {
  const palette = usePalette();
  const reduced = useReducedMotion();
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: reduced ? 'none' : 'fade', contentStyle: { backgroundColor: palette.background } }} />
    </>
  );
}

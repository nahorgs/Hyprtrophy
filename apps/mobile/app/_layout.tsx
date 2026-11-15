import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { beginBrowserWriteAccess } from '../src/browser-write-access';
import { StatusBar } from 'expo-status-bar';
import { usePalette } from '../src/ui';
import { MotionProvider, useReducedMotion } from '../src/motion';
import { ThemeProvider, useTheme } from '../src/theme';
import { cleanupWorkoutExports } from '../src/workout-sharing';
import { AccountProvider } from '../src/account-provider';

export default function Layout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
    DMSansSemiBold: require('@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf'),
    DMSansBold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
  });
  useEffect(() => { void cleanupWorkoutExports().catch(() => { /* Retry and report through Settings on next export. */ }); }, []);
  if (!fontsLoaded && !fontError) return <View style={loading.screen} accessible accessibilityLabel="HypertrophyIQ is loading">
    <View style={loading.mark} />
    <Text style={loading.name}>HypertrophyIQ</Text>
    <Text style={loading.detail}>Your training, day by day.</Text>
    <ActivityIndicator color="#E9A7B1" style={loading.spinner} accessibilityLabel="Loading" />
  </View>;
  return <ThemeProvider><MotionProvider><AccountProvider><Navigation /></AccountProvider></MotionProvider></ThemeProvider>;
}

const loading = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#252329', alignItems: 'center', justifyContent: 'center', padding: 24 },
  mark: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#800000', marginBottom: 24 },
  name: { color: '#FFFFFF', fontSize: 32, fontWeight: '700', letterSpacing: -1 },
  detail: { color: '#DED9E3', fontSize: 16, marginTop: 8 },
  spinner: { marginTop: 36 },
});

function Navigation() {
  const palette = usePalette();
  const reduced = useReducedMotion();
  const { scheme } = useTheme();
  const [writeNotice, setWriteNotice] = useState('');
  useEffect(() => beginBrowserWriteAccess(setWriteNotice), []);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {Platform.OS === 'web' && writeNotice ? <View style={{ backgroundColor: palette.card, padding: 12 }}><Text role="status" style={{ color: palette.text }}>{writeNotice}</Text></View> : null}
      <Stack screenOptions={{ headerShown: false, animation: reduced ? 'none' : 'fade', contentStyle: { backgroundColor: palette.background } }}>
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="activity" options={{ animation: 'none' }} />
        <Stack.Screen name="nutrition" options={{ animation: 'none' }} />
        <Stack.Screen name="history" options={{ animation: 'none' }} />
        <Stack.Screen name="settings" options={{ animation: 'none' }} />
      </Stack>
    </>
  );
}

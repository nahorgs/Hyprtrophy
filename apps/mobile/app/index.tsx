import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CalendarControl, WeekStrip } from '../src/calendar';
import { NutritionPanel, type ActivityDetail } from '../src/imported-metrics';
import { DailyOverview } from '../src/daily-overview';
import { Icon } from '../src/icon';
import { useDailyJournal, useJournalDay, useWorkoutAction } from '../src/journal';
import { labelCase } from '../src/label-case';
import { GreetingSymbol } from '../src/greeting-symbol';
import { Button, Copy, Heading, Page, ProfileButton, SettingsButton, WorkoutCard, maroon, plum, useDesktopLayout, useLocalData, usePalette } from '../src/ui';
import { readProfile } from '../src/profile';
import { profileGreeting } from '../src/profile-model';
import { displayDay } from '../src/workouts';

export default function Today() {
  const router = useRouter();
  const colors = usePalette();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 350 && fontScale <= 1.3;
  const { data: profile } = useLocalData(readProfile);
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => { const timer = setInterval(() => setHour(new Date().getHours()), 60000); return () => clearInterval(timer); }, []);
  const [actionFocused, setActionFocused] = useState(false);
  const [actionHovered, setActionHovered] = useState(false);
  const desktop = useDesktopLayout();
  const { day, today, selectDay } = useJournalDay();
  const { data, failed, refresh, activity, nutrition, goals } = useDailyJournal(day, true);
  const { action, error } = useWorkoutAction(day, Boolean(data?.active), Boolean(data) && !failed);
  const entries = data?.day === day ? data.history : [];
  const sets = entries.reduce((sum, workout) => sum + workout.setCount, 0);
  function openActivity(metric: ActivityDetail) {
    router.navigate({ pathname: '/activity', params: { day, metric } });
  }
  return (
    <Page tab="today" day={day} action={action} onToday={() => selectDay(today)}>
      <View style={styles.welcome}>
      <View style={styles.welcomeTop}>
        <View style={styles.logoSpace} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        <View style={styles.tools}><ProfileButton /><SettingsButton selected={false} onPress={() => router.navigate({ pathname: '/settings', params: { day } })} /></View></View>
      <CalendarControl day={day} onSelect={selectDay} centered={false} quiet />
      <View style={styles.greetingRow}>
        <Text accessibilityRole="header" style={[styles.sessionTitle, compact && styles.compactTitle, { color: colors.text }]}>{profile ? profileGreeting(profile.name, hour) : 'Welcome back'}</Text>
        <GreetingSymbol hour={hour} />
      </View>
      {failed ? <><Copy alert>Your daily readings couldn’t open. Saved records have been kept.</Copy><Button label="Retry daily readings" onPress={refresh} /></> : null}
      <WeekStrip day={day} onSelect={selectDay} />
      </View>
      {error ? <Copy alert>Couldn’t open a workout. Try again.</Copy> : null}
      <View style={styles.session}>
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} accessibilityState={{ disabled: action.disabled }} disabled={action.disabled}
          onFocus={() => setActionFocused(true)} onBlur={() => setActionFocused(false)}
          onHoverIn={() => setActionHovered(true)} onHoverOut={() => setActionHovered(false)}
          onPress={action.onPress} style={({ pressed }) => [styles.sessionAction,
            compact && styles.compactSession,
            { backgroundColor: pressed || actionHovered ? plum : maroon, opacity: action.disabled ? 0.6 : 1 },
            actionFocused && { outlineWidth: 2, outlineColor: colors.accent, outlineOffset: 3, outlineStyle: 'solid' }]}>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.sessionPhoto}>
            <Image source={require('../assets/images/workout-background.jpg')} resizeMode="cover" fadeDuration={0}
              accessible={false} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.7 }]} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.4)' }]} />
          </View>
          <View style={styles.sessionCopy}><Text style={[styles.sessionActionLabel, compact && { fontSize: 20, lineHeight: 26 }]}>{labelCase(action.label)}</Text>
            <Text style={styles.sessionDetail}>Exercises, sets & reps</Text>
            </View>
          <View style={[styles.sessionIcon, compact && { width: 40, height: 40, borderRadius: 20 }]}><Icon name={action.resume ? 'resume' : 'add'} size={22} color="#FFFFFF" /></View>
        </Pressable>
      </View>
      <View style={[styles.dashboard, desktop && styles.columns]}>
        <View style={[styles.dashboard, desktop && styles.column]}>
          <DailyOverview activity={activity} goals={goals} onOpen={openActivity} />
        </View>
        <View style={[styles.dashboard, desktop && styles.column]}>
          <NutritionPanel key={day} nutrition={nutrition} goals={goals}
            onOpen={() => router.navigate({ pathname: '/nutrition', params: { day } })} />
        </View>
      </View>
          <View style={[styles.log, { borderColor: colors.line }]}>
            <View style={styles.panelHeading}>
              <Heading>Training log</Heading>
              <Button label="View all" icon="next" accessibilityLabel="View All Workouts" quiet
                onPress={() => router.navigate({ pathname: '/history', params: { day } })} />
            </View>
            {failed ? <><Copy alert>Your workout data couldn’t open.</Copy><Button label="Retry" onPress={refresh} /></> :
              data?.day !== day ? <Copy>Opening your training log…</Copy> : <>
                {entries.length > 0 ? <Copy>{entries.length} finished workouts · {sets} saved sets</Copy> :
                  !data.active && <Copy>No workout logged for this day.</Copy>}
                {data.active && <Copy>{data.active.day === day ? 'Your workout is in progress.' :
                  'Open draft from ' + displayDay(data.active.day) + '.'}</Copy>}
                {entries.map(workout => <WorkoutCard key={workout.id} day={displayDay(workout.day)}
                  exerciseCount={workout.exerciseCount} setCount={workout.setCount}
                  onPress={() => router.navigate({ pathname: '/workout', params: { id: workout.id } })} />)}
              </>}
          </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  welcome: { gap: 0, paddingTop: 0, paddingBottom: 0 },
  welcomeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  tools: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  logoSpace: { flex: 1, minWidth: 80, minHeight: 44 },
  session: { minWidth: 0 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0, paddingBottom: 8 },
  sessionTitle: { flexShrink: 1, fontFamily: 'DMSansSemiBold', fontSize: 28, lineHeight: 36, letterSpacing: -0.8 },
  compactTitle: { fontSize: 24, lineHeight: 31, letterSpacing: -0.6 },
  sessionAction: { minHeight: 148, borderRadius: 32, borderCurve: 'continuous', paddingVertical: 28, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 16px 36px rgba(65,0,15,0.14)' },
  compactSession: { paddingHorizontal: 20, gap: 8 },
  sessionPhoto: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 32, overflow: 'hidden' },
  sessionIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF30', borderWidth: 1, borderColor: '#FFFFFF70', alignItems: 'center', justifyContent: 'center' },
  sessionCopy: { flex: 1, minWidth: 0, gap: 10 },
  sessionActionLabel: { fontFamily: 'DMSansBold', fontSize: 22, letterSpacing: -0.5, color: '#FFFFFF' },
  sessionDetail: { fontFamily: 'DMSans', fontSize: 13, lineHeight: 19, color: '#FFFFFF' },
  log: { gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16 },
  dashboard: { minWidth: 0, gap: 16 },
  columns: { flexDirection: 'row', alignItems: 'stretch', gap: 24 },
  column: { flex: 1 },
  panelHeading: { alignItems: 'center', gap: 2 },
});

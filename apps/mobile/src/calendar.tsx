import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Title, maroon, usePalette } from './ui';
import { dayDate, displayDay, localDay } from './workout-model';
import { useReducedMotion } from './motion';

const monthName = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function WeekStrip({ day, onSelect }: { day: string; onSelect: (day: string) => void }) {
  const colors = usePalette();
  const start = dayDate(day);
  start.setDate(start.getDate() - start.getDay());
  const today = localDay();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekStrip}>
    {weekdays.map((label, index) => {
      const date = new Date(start);
      date.setDate(date.getDate() + index);
      const value = localDay(date);
      const selected = value === day;
      return <Pressable key={label} accessibilityRole="button" accessibilityLabel={displayDay(value, 'full')}
        accessibilityState={{ selected, disabled: value > today }} disabled={value > today} onPress={() => onSelect(value)}
        {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
        style={({ pressed }) => [styles.weekDay, {
          backgroundColor: selected ? maroon : pressed ? colors.soft : 'transparent',
          borderColor: 'transparent', opacity: value > today ? 0.45 : 1,
        }]}>
        <Text style={[styles.weekLabel, { color: selected ? '#FFFFFF' : colors.muted }]}>{label}</Text>
        <Text style={[styles.weekNumber, { color: selected ? '#FFFFFF' : colors.text }]}>{date.getDate()}</Text>
        {value === today && !selected && <View style={[styles.todayDot, { backgroundColor: colors.accent }]} />}
      </Pressable>;
    })}
  </ScrollView>;
}

export function CalendarControl({ day, onSelect, title = 'Tracking date', centered = true }: {
  day: string; onSelect: (day: string) => void; title?: string; centered?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(day.slice(0, 7) + '-01');
  const [focusedDay, setFocusedDay] = useState<string>();
  const colors = usePalette();
  const reduced = useReducedMotion();
  const compact = useWindowDimensions().width < 350;
  const today = localDay();
  const currentMonth = today.slice(0, 7) + '-01';
  const first = dayDate(month);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((first.getDay() + daysInMonth) / 7) * 7 }, (_, index) => {
    const number = index + 1 - first.getDay();
    return number < 1 || number > daysInMonth ? null : number;
  });
  function move(amount: number) {
    const target = dayDate(month);
    target.setMonth(target.getMonth() + amount);
    const next = localDay(target);
    if (next < '0001-01-01') return;
    setMonth(next > currentMonth ? currentMonth : next);
  }
  function choose(value: string) {
    onSelect(value);
    setOpen(false);
  }
  return (
    <>
      <View style={[styles.trigger, centered && { width: '100%', marginLeft: 0, alignItems: 'center' }]}>
        <Button quiet icon="calendar" labelSize={16} label={displayDay(day, 'full') + '  ▾'} accessibilityLabel={title + ', ' + displayDay(day, 'full')} onPress={() => {
          setMonth(day.slice(0, 7) + '-01');
          setOpen(true);
        }} />
      </View>
      <Modal visible={open} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.overlay}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.center, compact && styles.compactCenter]}>
            <View accessibilityViewIsModal style={[styles.dialog, compact && styles.compactDialog,
              { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Title title="Choose a date" subtitle="Log or review today and past days." />
              <View style={styles.monthHeader}>
                <Button label="‹" accessibilityLabel="Previous month" quiet onPress={() => move(-1)} />
                <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.month, { color: colors.text }]}>
                  {monthName.format(first)}
                </Text>
                <Button label="›" accessibilityLabel="Next month" quiet disabled={month >= currentMonth} onPress={() => move(1)} />
              </View>
              <View style={styles.week}>
                {weekdays.map(name => <Text key={name} style={[styles.weekday, { color: colors.muted }]}>{name}</Text>)}
              </View>
              {Array.from({ length: days.length / 7 }, (_, week) => (
                <View key={week} style={styles.week}>
                  {days.slice(week * 7, week * 7 + 7).map((number, slot) => {
                    if (number === null) return <View key={slot} style={styles.blank} />;
                    const value = month.slice(0, 8) + String(number).padStart(2, '0');
                    const selected = day === value;
                    const disabled = value > today;
                    return (
                      <Pressable key={slot} accessibilityRole="button" accessibilityLabel={displayDay(value, 'full')}
                        accessibilityState={{ selected, disabled }} disabled={disabled} onPress={() => choose(value)}
                        {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
                        onFocus={() => setFocusedDay(value)} onBlur={() => setFocusedDay(undefined)}
                        style={({ pressed }) => [styles.cell, {
                          backgroundColor: selected || pressed ? colors.soft : 'transparent',
                          borderColor: selected || focusedDay === value ? colors.accent : 'transparent',
                          borderWidth: focusedDay === value ? 2 : 1,
                          opacity: disabled ? 0.45 : 1,
                        }]}>
                        <Text style={[styles.day, { color: selected ? colors.accent : colors.text }]}>{number}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              <View style={styles.toolbar}>
                <Button label="‹ Previous year" quiet onPress={() => move(-12)} />
                <Button label="Next year ›" quiet disabled={month >= currentMonth} onPress={() => move(12)} />
              </View>
              <View style={styles.toolbar}>
                <Button label="Jump to today" onPress={() => choose(today)} />
                <Button label="Close calendar" quiet onPress={() => setOpen(false)} />
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { alignSelf: 'flex-start', maxWidth: '100%', marginLeft: -12 },
  overlay: { flex: 1, backgroundColor: 'rgba(29, 12, 23, 0.55)' },
  center: { flexGrow: 1, justifyContent: 'center', padding: 8 },
  compactCenter: { paddingHorizontal: 0 },
  dialog: { alignSelf: 'center', width: '100%', maxWidth: 430, borderRadius: 20, borderWidth: 1, padding: 12, gap: 5 },
  compactDialog: { paddingHorizontal: 5 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 3 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 2 },
  month: { flex: 1, textAlign: 'center', fontSize: 18, fontFamily: 'ManropeBold' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, fontFamily: 'ManropeBold' },
  cell: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1 },
  blank: { flex: 1 },
  day: { fontSize: 15, fontFamily: 'ManropeBold' },
  weekStrip: { flexGrow: 1, gap: 4, paddingBottom: 2 },
  weekDay: { flex: 1, minWidth: 32, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 4, borderWidth: 1 },
  weekLabel: { fontSize: 11, fontFamily: 'Manrope' },
  weekNumber: { fontSize: 16, fontFamily: 'ManropeBold', fontVariant: ['tabular-nums'] },
  todayDot: { width: 4, height: 4, borderRadius: 2, position: 'absolute', bottom: 2 },
});

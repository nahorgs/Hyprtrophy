import { Stack, useFocusEffect, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Alert, BackHandler, Platform, StyleSheet, View, type TextInputInstance } from 'react-native';
import { Button, Card, Copy, Field, Heading, Page, Title } from './ui';
import { readRoutines, updateRoutine } from './workouts';
import type { Routine } from './workout-model';
import { RoutineEditFailure } from './routine-edit-model';

type Row = { key: number; name: string };

export function RoutineEditor({ initial }: { initial: Routine }) {
  const router = useRouter();
  const [baseline, setBaseline] = useState(initial);
  const [name, setName] = useState(initial.name);
  const [rows, setRows] = useState<Row[]>(() => initial.exercises.map((name, key) => ({ key, name })));
  const nextKey = useRef(initial.exercises.length);
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState<'name' | number>();
  const [conflict, setConflict] = useState(false);
  const [status, setStatus] = useState('');
  const [focusKey, setFocusKey] = useState<number | 'name' | null>(null);
  const nameRef = useRef<TextInputInstance>(null);
  const rowRefs = useRef(new Map<number, RefObject<TextInputInstance | null>>());
  const prompting = useRef(false);
  const savedAttempt = useRef('');
  const dirty = name !== baseline.name || rows.length !== baseline.exercises.length || rows.some((row, i) => row.name !== baseline.exercises[i]);
  const signature = JSON.stringify([name, rows.map(row => row.name)]);

  function ask(title: string, message: string, label: string, perform: () => void) {
    if (prompting.current) return;
    prompting.current = true;
    const close = () => { prompting.current = false; };
    const confirm = () => { close(); perform(); };
    if (Platform.OS === 'web') {
      if (window.confirm(title + '\n\n' + message)) confirm(); else close();
    } else Alert.alert(title, message, [
      { text: 'Keep editing', style: 'cancel', onPress: close },
      { text: label, style: 'destructive', onPress: confirm },
    ], { cancelable: true, onDismiss: close });
  }
  usePreventRemove(dirty, ({ repeat }) => ask('Leave without saving?', 'Your routine changes will be discarded. Saved routines and workouts are kept.',
    'Leave', () => {
      setName(baseline.name);
      setRows(baseline.exercises.map(name => ({ key: nextKey.current++, name })));
      repeat();
    }));
  useFocusEffect(useCallback(() => {
    if (!dirty) return;
    if (Platform.OS === 'web') {
      const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
      window.addEventListener('beforeunload', prevent);
      return () => window.removeEventListener('beforeunload', prevent);
    }
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      ask('Leave without saving?', 'Your routine changes will be discarded. Saved routines and workouts are kept.', 'Leave', () => BackHandler.exitApp());
      return true;
    });
    return () => subscription.remove();
  }, [dirty, router]));
  useEffect(() => {
    if (focusKey === 'name') nameRef.current?.focus();
    else if (focusKey !== null) rowRefs.current.get(focusKey)?.current?.focus();
    if (focusKey !== null) setFocusKey(null);
    const retained = new Set(rows.map(row => row.key));
    for (const key of rowRefs.current.keys()) if (!retained.has(key)) rowRefs.current.delete(key);
  }, [rows, focusKey]);

  function changed() { if (!conflict) setError(''); setErrorField(undefined); setStatus(''); }
  function move(index: number, step: number) {
    const target = index + step;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next); changed(); setFocusKey(rows[index].key);
    setStatus((rows[index].name || 'Exercise') + ' moved to position ' + (target + 1) + '.');
  }
  function remove(index: number) {
    if (rows.length === 1) return;
    const next = rows.filter((_, i) => i !== index);
    setRows(next); changed(); setFocusKey(next[Math.min(index, next.length - 1)].key);
    setStatus('Exercise removed from this routine. Saved workouts are unchanged.');
  }
  function save() {
    if (!dirty || conflict || savedAttempt.current === signature) return;
    try {
      const saved = updateRoutine(baseline.id, baseline.version, { name, exercises: rows.map(row => row.name) });
      savedAttempt.current = signature;
      setBaseline(saved); setName(saved.name);
      setRows(rows.map((row, i) => ({ ...row, name: saved.exercises[i] })));
      changed(); setStatus('Routine saved. Future workouts use this version; existing workouts are unchanged.');
    } catch (failure) {
      setStatus('');
      if (failure instanceof RoutineEditFailure) {
        setError(failure.message); setErrorField(failure.field);
        setConflict(failure.kind === 'conflict');
      } else { setError('Couldn’t save this routine. Your changes are kept here. Try again.'); setErrorField(undefined); }
    }
  }
  function reset(saved: Routine) {
    setBaseline(saved); setName(saved.name);
    setRows(saved.exercises.map(name => ({ key: nextKey.current++, name })));
    savedAttempt.current = ''; setConflict(false); setError(''); setErrorField(undefined); setStatus(''); setFocusKey('name');
  }
  function reload(confirm = true) {
    const perform = () => {
      try {
        const saved = readRoutines().find(routine => routine.id === baseline.id);
        if (!saved) { setError('This routine was removed. Your changes are still here; it has not been recreated.'); return; }
        reset(saved); setStatus('Saved routine loaded.');
      } catch { setError('Couldn’t reload this routine. Your changes are kept here. Try again.'); }
    };
    if (dirty && confirm) ask('Reload saved routine?', 'This replaces the changes shown here with the saved routine.', 'Reload', perform);
    else perform();
  }
  return <Page action={{ label: 'Save changes', onPress: save, disabled: !dirty || conflict }}>
    <Stack.Screen options={{ gestureEnabled: !dirty }} />
    <View style={styles.start}><Button label="Back to workouts" icon="back" quiet
      onPress={() => router.canGoBack() ? router.back() : router.replace('/history')} /></View>
    <Title title="Edit routine" subtitle="For your next workout" />
    <Copy>Edit your own exercise list. Sets and weights are not part of a routine; existing workouts keep their original exercises and routine version.</Copy>
    <Field label="Routine name" value={name} inputRef={nameRef} maxLength={60}
      errorText={errorField === 'name' ? error : undefined} onChangeText={value => { setName(value); changed(); }} />
    <Heading>Exercise order</Heading>
    <Copy>Use Move up and Move down to change the order. Keep at least one exercise.</Copy>
    {rows.map((row, index) => {
      if (!rowRefs.current.has(row.key)) rowRefs.current.set(row.key, { current: null });
      return <Card key={row.key}>
        <Field label={'Exercise ' + (index + 1)} value={row.name} maxLength={60} inputRef={rowRefs.current.get(row.key)}
          accessibilityLabel={'Exercise ' + (index + 1) + ' name'}
          errorText={errorField === index ? error : undefined}
          onChangeText={name => { setRows(rows.map(item => item.key === row.key ? { ...item, name } : item)); changed(); }} />
        <View style={styles.actions}>
          <Button label="Move up" quiet disabled={index === 0} accessibilityLabel={'Move up, exercise ' + (index + 1) + ', ' + (row.name || 'unnamed')}
            onPress={() => move(index, -1)} />
          <Button label="Move down" quiet disabled={index === rows.length - 1} accessibilityLabel={'Move down, exercise ' + (index + 1) + ', ' + (row.name || 'unnamed')}
            onPress={() => move(index, 1)} />
          <Button label="Remove" quiet disabled={rows.length === 1} accessibilityLabel={'Remove exercise ' + (index + 1) + ', ' + (row.name || 'unnamed')}
            onPress={() => remove(index)} />
        </View>
      </Card>;
    })}
    <Button label="Add exercise" icon="add" disabled={rows.length >= 100} onPress={() => {
      const key = nextKey.current++; setRows([...rows, { key, name: '' }]); changed(); setFocusKey(key);
    }} />
    {rows.length >= 100 ? <Copy>This routine has the maximum of 100 exercises.</Copy> : null}
    {error && errorField === undefined ? <Copy alert>{error}</Copy> : null}
    {status ? <Copy status>{status}</Copy> : null}
    {conflict ? <Button label="Reload saved routine" onPress={() => reload()} /> : null}
    <Button label="Cancel changes" quiet disabled={!dirty} onPress={() => conflict ? reload(false) : reset(baseline)} />
  </Page>;
}

const styles = StyleSheet.create({
  start: { alignSelf: 'flex-start' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

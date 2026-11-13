import { Stack, useFocusEffect, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, BackHandler, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { CalendarControl } from '../src/calendar';
import { ActionRow, Button, Card, Copy, Field, Heading, IconBadge, Page, Title, useLocalData, usePalette } from '../src/ui';
import {
  addExercise, allocateSetId, changeWorkoutDay, deleteSet, discardDraft, finishWorkout, parseSet, readWeightUnit, saveWeightUnit,
  readWorkout, renameExercise, removeEmptyExercise, saveSet, saveRoutineFromWorkout, type ExerciseLog, type SetLog,
} from '../src/workouts';
import { weightText, type WeightUnit } from '../src/workout-model';
import { PreviousSets } from '../src/previous-exercise';

const catalog = [
  'Bench press', 'Dumbbell bench press', 'Incline bench press', 'Back squat', 'Goblet squat',
  'Deadlift', 'Romanian deadlift', 'Dumbbell row', 'Lat pulldown', 'Overhead press',
  'Pull-up', 'Push-up', 'Reverse lunge', 'Hip thrust', 'Plank',
];

type SetDraft = { id: string; exerciseId: string; position: number; reps: string; weight: string; rir: string;
  unit: WeightUnit; originalWeight: string; originalGrams: number | null };

function confirmRemoval(title: string, message: string, label: string, onConfirm: () => void, onCancel = () => {}) {
  if (Platform.OS === 'web') {
    if (window.confirm(title + '\n\n' + message)) onConfirm();
    else onCancel();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel', onPress: onCancel },
    { text: label, style: 'destructive', onPress: onConfirm },
  ], { cancelable: true, onDismiss: onCancel });
}

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <WorkoutEditor key={id} id={id} />;
}

function WorkoutEditor({ id }: { id?: string }) {
  const router = useRouter();
  const read = useCallback(() => id ? readWorkout(id) : null, [id]);
  const { data: workout, failed, refresh } = useLocalData(read);
  const { data: unit, failed: unitFailed, refresh: refreshUnit } = useLocalData(readWeightUnit);
  const [name, setName] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [setDraft, setSetDraft] = useState<SetDraft>();
  const [renaming, setRenaming] = useState<{ id: string; name: string }>();
  const [error, setError] = useState('');
  const [setFeedback, setSetFeedback] = useState('');
  const [invalidField, setInvalidField] = useState<'reps' | 'weight' | 'rir'>();
  const [statusText, setStatusText] = useState('');
  const [routineName, setRoutineName] = useState('');
  const [savingRoutine, setSavingRoutine] = useState(false);
  const [routineError, setRoutineError] = useState('');
  const savedRoutine = useRef<string | null>(null);
  const leavePrompt = useRef(false);
  const confirmedDiscard = useRef(false);
  const colors = usePalette();
  const hasInput = Boolean(setDraft || renaming || name.trim() || savingRoutine);
  function discardInput() {
    setSetDraft(undefined); setRenaming(undefined); setName(''); setSavingRoutine(false);
  }
  usePreventRemove(hasInput, ({ repeat }) => {
    // SDK 58 queues the original action after the updated prevention condition commits.
    if (confirmedDiscard.current) { discardInput(); repeat(); return; }
    if (leavePrompt.current) return;
    leavePrompt.current = true;
    const close = () => { leavePrompt.current = false; };
    confirmRemoval('Leave without saving?', 'Your current input will be discarded. Saved sets are stored.', 'Leave',
      () => { close(); discardInput(); repeat(); }, close);
  });
  useFocusEffect(useCallback(() => {
    if (!hasInput) return;
    if (Platform.OS === 'web') {
      const preventReload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
      window.addEventListener('beforeunload', preventReload);
      return () => window.removeEventListener('beforeunload', preventReload);
    }
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      // Stack navigation is handled by usePreventRemove. Android app exit is not.
      if (router.canGoBack()) return false;
      if (leavePrompt.current) return true;
      leavePrompt.current = true;
      const close = () => { leavePrompt.current = false; };
      confirmRemoval('Leave without saving?', 'Your current input will be discarded. Saved sets are stored.', 'Leave',
        () => { close(); BackHandler.exitApp(); }, close);
      return true;
    });
    return () => subscription.remove();
  }, [hasInput, router]));
  const { fontScale } = useWindowDimensions();
  const setCount = workout?.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0) ?? 0;
  const showingSearch = !setDraft && (searchOpen || workout?.exercises.length === 0);
  const normalizedName = name.trim().toLowerCase();
  const suggestions = normalizedName
    ? catalog.filter(item => item.toLowerCase().includes(normalizedName))
      .sort((left, right) => Number(right.toLowerCase().startsWith(normalizedName)) - Number(left.toLowerCase().startsWith(normalizedName))).slice(0, 4)
    : [];

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(workout?.completedAt ? '/history' : '/');
  }

  function leave() {
    goBack();
  }

  function saveName() {
    if (!id || !renaming) return;
    try {
      renameExercise(id, renaming.id, renaming.name);
      setRenaming(undefined);
      setError('');
      setStatusText('Exercise name updated.');
      refresh();
    } catch {
      setError('Enter an exercise name between 1 and 60 characters.');
    }
  }

  function removeEmpty(exerciseId: string) {
    if (!id) return;
    try {
      if (!removeEmptyExercise(id, exerciseId)) throw new Error('Exercise has saved sets');
      setError('');
      refresh();
    } catch {
      setError('Couldn’t remove this exercise. Only an exercise without sets can be removed here.');
    }
  }

  function add(exerciseName = name) {
    if (!id || setDraft || !exerciseName.trim()) return;
    try {
      const exercise = addExercise(id, exerciseName);
      setName('');
      setSearchOpen(false);
      setError('');
      setStatusText('');
      refresh();
      openSet(exercise);
    } catch {
      setError('Couldn’t add the exercise. Your entry is ready to retry.');
    }
  }

  function openSet(exercise: ExerciseLog, existing?: SetLog) {
    if (!unit || unitFailed) { setError('Your weight unit could not load. Retry before logging a set.'); return; }
    const last = existing ?? exercise.sets[exercise.sets.length - 1];
    try { setSetDraft({
      id: existing?.id ?? allocateSetId(), unit,
      exerciseId: exercise.id, position: existing?.position ?? (last?.position ?? 0) + 1,
      reps: last ? String(last.reps) : '', weight: weightText(last?.loadGrams ?? null, unit),
      originalWeight: weightText(last?.loadGrams ?? null, unit), originalGrams: last?.loadGrams ?? null,
      rir: existing?.rir == null ? '' : String(existing.rir),
    }); } catch { setError('Couldn’t open this set. Try again.'); return; }
    setStatusText('');
    setSetFeedback('');
    setInvalidField(undefined);
  }

  function commitSet() {
    if (!id || !setDraft) return;
    const parsed = parseSet(setDraft.reps, setDraft.weight, setDraft.unit, setDraft.rir);
    if ('error' in parsed) {
      setSetFeedback(parsed.error ?? '');
      setInvalidField(parsed.field);
      return;
    }
    try {
      saveSet(id, setDraft.exerciseId, { id: setDraft.id, position: setDraft.position, ...parsed.value,
        loadGrams: setDraft.weight === setDraft.originalWeight ? setDraft.originalGrams : parsed.value.loadGrams });
      setStatusText('Set ' + setDraft.position + ' saved.');
      setSetDraft(undefined);
      setSetFeedback('');
      refresh();
    } catch {
      setInvalidField(undefined);
      setSetFeedback('Couldn’t save this set. Your entries are ready to retry.');
    }
  }

  function confirmDelete(exercise: ExerciseLog, position: number) {
    if (!id) return;
    confirmRemoval('Remove this set?', exercise.name + ', set ' + position, 'Remove set', () => {
        try {
          if (!deleteSet(id, exercise.id, position)) {
            setError('A finished workout needs at least one saved set.');
            return;
          }
          if (setDraft?.exerciseId === exercise.id && setDraft.position === position) setSetDraft(undefined);
          setError('');
          refresh();
        } catch {
          setError('Couldn’t remove the set. Try again.');
        }
    });
  }

  function finish() {
    if (!id) return;
    try {
      if (!finishWorkout(id)) {
        setError('Save at least one set before finishing this workout.');
        return;
      }
      router.replace('/history');
    } catch {
      setError('Couldn’t finish your workout. Your saved sets are ready when you retry.');
    }
  }

  function confirmDiscard() {
    if (!id) return;
    confirmRemoval('Discard workout?', 'This removes the draft and all of its sets.', 'Discard workout', () => {
        try {
          discardDraft(id);
          // Discard was already confirmed and committed; do not prompt again.
          confirmedDiscard.current = true;
          router.replace('/');
        } catch {
          setError('Couldn’t discard the draft. Try again.');
        }
    });
  }

  function selectDate(day: string) {
    if (!id) return;
    try {
      changeWorkoutDay(id, day);
      setError('');
      setStatusText('Workout date updated.');
      refresh();
    } catch {
      setError('Couldn’t change the workout date. Try again.');
    }
  }

  function changeUnit(next: WeightUnit) {
    try { saveWeightUnit(next); refreshUnit(); setError(''); }
    catch { setError('Couldn’t save your weight unit. Try again.'); }
  }

  function saveRoutine() {
    if (!id || savedRoutine.current) return;
    try {
      const routine = saveRoutineFromWorkout(id, routineName);
      savedRoutine.current = routine.id;
      setSavingRoutine(false); setRoutineError(''); setRoutineName('');
      setStatusText('Routine saved. Find it in Workouts → Routines.');
    } catch { setRoutineError('Couldn’t save the routine. Use a name of 1–60 characters, then retry. Your workout is unchanged.'); }
  }

  return (
    <Page action={workout && !failed && !setDraft && !renaming ? {
      label: workout.completedAt ? 'Done' : 'Finish workout',
      onPress: workout.completedAt ? leave : finish,
      disabled: Boolean(name.trim()) || (!workout.completedAt && setCount === 0),
    } : undefined}>
      <Stack.Screen options={{ gestureEnabled: !hasInput }} />
      <View style={styles.back}><Button label="Back" icon="back" quiet onPress={leave} /></View>
      <Title title={workout?.completedAt ? 'Workout details' : 'Log workout'}
        subtitle={workout ? setCount + (setCount === 1 ? ' set saved' : ' sets saved') : undefined} />
      {failed ? <><Copy alert>Couldn’t open this workout.</Copy><Button label="Retry" onPress={refresh} /></> :
        workout === undefined ? <Copy>Opening workout…</Copy> :
        !workout ? <Copy>This workout could not be found.</Copy> : <>
          <CalendarControl day={workout.day} onSelect={selectDate} title="Workout date" />
          {workout.template ? <Copy>From {workout.template.name} · version {workout.template.version}</Copy> : null}
          <View style={styles.actions}>
            <Copy>Weight unit</Copy>
            {(['lb', 'kg'] as const).map(value => <Button key={value} label={value} selected={unit === value}
              disabled={Boolean(setDraft)} accessibilityLabel={'Weight unit, ' + value}
              onPress={() => changeUnit(value)} />)}
          </View>
          {unitFailed ? <><Copy alert>Your weight unit couldn’t load.</Copy><Button label="Retry weight unit" onPress={refreshUnit} /></> : null}
          {statusText ? <Copy status>{statusText}</Copy> : null}
          {workout.completedAt && !setDraft && !renaming ? savingRoutine ? <Card>
            <Heading>Save as routine</Heading>
            <Copy>Keep the exercises and their order. Logged sets and weights won’t be copied.</Copy>
            <Field label="Routine name" value={routineName} onChangeText={setRoutineName} maxLength={60} autoFocus
              errorText={routineError || undefined} returnKeyType="done" onSubmitEditing={saveRoutine} />
            <View style={[styles.actions, { flexWrap: 'wrap' }]}>
              <Button label="Save routine" primary onPress={saveRoutine} />
              <Button label="Cancel" quiet onPress={() => { setSavingRoutine(false); setRoutineName(''); setRoutineError(''); }} />
            </View>
          </Card> : <Button label="Save as routine" quiet icon="add" onPress={() => { savedRoutine.current = null; setSavingRoutine(true); }} /> : null}
          {workout.exercises.map(exercise => (
            <Card inset key={exercise.id}>
              {renaming?.id === exercise.id ? <>
                <Field label="Exercise name" value={renaming.name} maxLength={60} autoFocus
                  onChangeText={name => setRenaming({ ...renaming, name })} />
                <View style={styles.actions}><View style={styles.grow}><Button label="Save name" icon="check" primary onPress={saveName} /></View>
                  <Button label="Cancel" quiet onPress={() => setRenaming(undefined)} /></View>
              </> : <View style={styles.exerciseHeader}>
                <IconBadge name="workouts" tone="purple" />
                <View style={styles.grow}><Heading preserveCase>{exercise.name}</Heading></View>
                <Button label="Edit" icon="edit" quiet accessibilityLabel={'Edit exercise name, ' + exercise.name}
                  disabled={Boolean(setDraft || renaming)} onPress={() => setRenaming({ id: exercise.id, name: exercise.name })} />
              </View>}
              {unit && !unitFailed ? <PreviousSets workoutId={workout.id} name={exercise.name} unit={unit} /> : null}
              {exercise.sets.length ? exercise.sets.filter(set =>
                setDraft?.exerciseId !== exercise.id || setDraft.position !== set.position
              ).map(set => (
                <ActionRow compact key={set.position} title={'Set ' + set.position}
                  detail={set.reps + ' reps' + (set.loadGrams === null ? '' : ' · ' + weightText(set.loadGrams, unit ?? 'lb') + ' ' + (unit ?? 'lb')) +
                    (set.rir == null ? '' : ' · RIR ' + set.rir)}
                  trailing="Edit" label={'Edit set ' + set.position + ', ' + exercise.name + ', ' + set.reps + ' reps' +
                    (set.loadGrams === null ? '' : ', ' + weightText(set.loadGrams, unit ?? 'lb') + ' ' + (unit ?? 'lb')) +
                    (set.rir == null ? '' : ', RIR ' + set.rir)}
                  disabled={Boolean(setDraft || renaming)} onPress={() => openSet(exercise, set)} />
              )) : <Copy>No saved sets yet.</Copy>}
              {setDraft?.exerciseId === exercise.id ? (
                <View style={[styles.editor, { backgroundColor: colors.surface }]}>
                  <Heading>{'Set ' + setDraft.position}</Heading>
                  <View style={[styles.inputs, fontScale > 1.4 && styles.stacked]}>
                    <View style={styles.grow}><Field label="Reps" value={setDraft.reps} keyboardType="number-pad" autoFocus
                      errorText={invalidField === 'reps' ? setFeedback : undefined}
                      accessibilityLabel={'Reps, set ' + setDraft.position + ', ' + exercise.name} maxLength={16}
                      onChangeText={reps => setSetDraft({ ...setDraft, reps })} /></View>
                    <View style={styles.grow}><Field label={'Weight (' + setDraft.unit + '), optional'} value={setDraft.weight} keyboardType="decimal-pad"
                      errorText={invalidField === 'weight' ? setFeedback : undefined}
                      accessibilityLabel={'Weight (' + setDraft.unit + '), optional, set ' + setDraft.position + ', ' + exercise.name} maxLength={20}
                      onChangeText={weight => setSetDraft({ ...setDraft, weight })} /></View>
                  </View>
                  <Field label="RIR, optional" value={setDraft.rir} keyboardType="number-pad" maxLength={16}
                    errorText={invalidField === 'rir' ? setFeedback : undefined}
                    accessibilityLabel={'RIR, optional, set ' + setDraft.position + ', ' + exercise.name}
                    accessibilityHint="Repetitions in reserve: how many more reps you believe you could complete."
                    onChangeText={rir => setSetDraft({ ...setDraft, rir })} />
                  <Copy>RIR means repetitions in reserve. Leave it blank if you didn’t track it.</Copy>
                  {setFeedback && !invalidField ? <Copy alert>{setFeedback}</Copy> : null}
                  <View style={styles.actions}>
                    <View style={styles.grow}><Button label="Save set" icon="check" onPress={commitSet} primary /></View>
                    <Button label="Cancel" quiet onPress={() => setSetDraft(undefined)} />
                  </View>
                  {exercise.sets.some(set => set.position === setDraft.position) ?
                    <Button label="Remove set" quiet onPress={() => confirmDelete(exercise, setDraft.position)} /> : null}
                </View>
              ) : !setDraft && !renaming ? <View style={styles.actions}>
                <View style={styles.grow}><Button label="Add set" icon="add" quiet onPress={() => openSet(exercise)} /></View>
                {exercise.sets.length === 0 && <Button label="Remove" quiet accessibilityLabel={'Remove empty exercise, ' + exercise.name}
                  onPress={() => removeEmpty(exercise.id)} />}
              </View> : null}
            </Card>
          ))}
          {showingSearch && !renaming ? <Card>
            <Heading>Add an exercise</Heading>
            <Field label="Exercise name" placeholder="Search or enter your own" value={name}
              onChangeText={setName} maxLength={60} autoCapitalize="sentences" autoFocus={searchOpen}
              returnKeyType="done" onSubmitEditing={() => add(catalog.find(item => item.toLowerCase() === normalizedName) ?? name)} />
            {suggestions.map(suggestion => <ActionRow key={suggestion} title={suggestion} trailing="+"
              icon="workouts" tone="purple" label={'Add ' + suggestion} onPress={() => add(suggestion)} />)}
            {name.trim() && !suggestions.some(item => item.toLowerCase() === normalizedName) ?
              <Button label={`Add “${name.trim()}”`} onPress={() => add()} primary /> : null}
            {searchOpen ? <Button label="Close exercise search" quiet onPress={() => { setSearchOpen(false); setName(''); }} /> : null}
          </Card> : !setDraft && !renaming ? <Button label="Add exercise" icon="add" onPress={() => setSearchOpen(true)} /> : null}
          {error ? <Copy alert>{error}</Copy> : null}
          {!workout.completedAt && !setDraft && !renaming ? <>
            <Copy>{setCount === 0 ? 'Save your first set to finish the workout.' : 'Your saved sets stay with the draft if you leave.'}</Copy>
            <View style={styles.back}><Button label="Discard draft" quiet onPress={confirmDiscard} /></View>
          </> : null}
        </>}
    </Page>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  editor: { gap: 14, paddingVertical: 12 },
  inputs: { flexDirection: 'row', gap: 8 },
  stacked: { flexDirection: 'column' },
  grow: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  exerciseHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
});

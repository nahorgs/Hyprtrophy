import { cleanExerciseName, isPastOrToday, localDay, type ExerciseLog, type SetLog, type Workout, type WorkoutSummary } from './workout-model';
import type { DailyGoals, MacroTotals, ManualActivity } from './health-model';
import { validateActivity, validateGoals, validateMacros, validateSet, validateWorkouts, validateRoutines, validateWorkoutExport } from './data-validation';
import { validateWeightUnit, workoutExport, type WeightUnit, type Routine, type PreviousExercise, type ExerciseHistoryEntry, type WorkoutExport } from './workout-model';
import { routineRevision } from './routine-edit-model';
import { MAX_PROGRESS_SETS, progressRange, summarizeExerciseProgress, type ProgressDays, type ProgressSet } from './exercise-progress-model';
import { assertBrowserWriteAccess } from './browser-write-access';
import { historyWeeks, validateHistoryPage, type HistoryPage, type TrainingStats } from './history-model';
export { displayDay, localDay, parseSet, poundsText, type ExerciseLog, type SetLog } from './workout-model';

const storageKey = 'hypertrophyiq.preview.workouts.v1';
const routinesKey = 'hypertrophyiq.preview.routines.v1';

let snapshot: { raw: string | null; workouts: Workout[]; migrated?: boolean; summaries?: WorkoutSummary[] } | undefined;
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') { Object.freeze(value); for (const child of Object.values(value)) freeze(child); }
  return value;
}
function read(mutable = false): Workout[] {
  const stored = window.localStorage.getItem(storageKey);
  if (snapshot?.raw === stored) return mutable
    ? snapshot.migrated ? JSON.parse(JSON.stringify(snapshot.workouts)) : JSON.parse(stored ?? '[]')
    : snapshot.workouts;
  if (stored === null) { snapshot = { raw: null, workouts: freeze([] as Workout[]) }; return []; }
  const workouts: unknown = JSON.parse(stored);
  validateWorkouts(workouts);
  let migrated = false;
  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      for (const set of exercise.sets) {
        if (!set.id) {
          set.id = window.crypto.randomUUID();
          set.rir = set.rir ?? null;
          set.loggedAt = null;
          set.updatedAt = null;
          migrated = true;
        }
      }
    }
  }
  // Reading legacy data must work even when another tab holds the writer lock.
  // Keep generated IDs in the private snapshot; the next actual edit commits
  // them together with that edit, after acquiring the lock.
  if (migrated) validateWorkouts(workouts);
  snapshot = { raw: stored, workouts, migrated };
  return mutable ? JSON.parse(JSON.stringify(workouts)) : workouts;
}

function write(workouts: Workout[]) {
  assertBrowserWriteAccess();
  validateWorkouts(workouts);
  window.localStorage.setItem(storageKey, JSON.stringify(workouts));
  snapshot = undefined;
}

export function readRoutines(): Routine[] {
  const stored = window.localStorage.getItem(routinesKey);
  const routines: unknown = stored === null ? [] : JSON.parse(stored);
  validateRoutines(routines);
  return routines;
}

export function saveRoutineFromWorkout(workoutId: string, name: string, routineId?: string) {
  assertBrowserWriteAccess();
  const workout = readWorkout(workoutId);
  if (!workout?.completedAt) throw new Error('Choose a finished workout');
  const routines = readRoutines();
  const existing = routineId ? routines.find(routine => routine.id === routineId) : undefined;
  if (routineId && !existing) throw new Error('Routine not found');
  const saved: Routine = { id: existing?.id ?? allocateSetId(), version: (existing?.version ?? 0) + 1,
    name: cleanExerciseName(name), exercises: workout.exercises.map(exercise => exercise.name) };
  const next = existing ? routines.map(routine => routine.id === saved.id ? saved : routine) : [...routines, saved];
  validateRoutines(next);
  window.localStorage.setItem(routinesKey, JSON.stringify(next));
  return saved;
}

export function startRoutineWorkout(routineId: string, day = localDay()) {
  assertBrowserWriteAccess();
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  const workouts = read(true);
  const active = workouts.find(workout => workout.completedAt === null);
  if (active) return active.id;
  const routine = readRoutines().find(item => item.id === routineId);
  if (!routine) throw new Error('Routine not found');
  const id = allocateSetId();
  workouts.push({ id, day, startedAt: new Date().toISOString(), completedAt: null,
    template: { id: routine.id, version: routine.version, name: routine.name },
    exercises: routine.exercises.map(name => ({ id: allocateSetId(), name, sets: [] })) });
  write(workouts);
  return id;
}

export function deleteRoutine(id: string) {
  assertBrowserWriteAccess();
  const next = readRoutines().filter(routine => routine.id !== id);
  window.localStorage.setItem(routinesKey, JSON.stringify(next));
}

export function updateRoutine(id: string, expectedVersion: number, input: unknown): Routine {
  assertBrowserWriteAccess();
  const routines = readRoutines();
  const current = routines.find(routine => routine.id === id);
  const next = routineRevision(current, expectedVersion, input);
  if (next !== current) {
    const updated = routines.map(routine => routine.id === id ? next : routine);
    validateRoutines(updated);
    window.localStorage.setItem(routinesKey, JSON.stringify(updated));
  }
  return next;
}

export function previousExercise(workoutId: string, name: string): PreviousExercise | null {
  const workouts = read();
  const current = findWorkout(workouts, workoutId);
  if (!current) return null;
  const cleaned = cleanExerciseName(name);
  const candidates = workouts.filter(workout => workout.id !== workoutId && workout.completedAt !== null && workout.day <= current.day)
    .sort((left, right) => right.day.localeCompare(left.day) || right.completedAt!.localeCompare(left.completedAt!));
  for (const workout of candidates) {
    const exercise = workout.exercises.find(item => item.name === cleaned && item.sets.length > 0);
    if (exercise) return { day: workout.day, sets: exercise.sets.map(set => ({ ...set })) };
  }
  return null;
}

export function loggedExerciseNames(): string[] {
  return [...new Set(read().filter(workout => workout.completedAt !== null)
    .flatMap(workout => workout.exercises.filter(exercise => exercise.sets.length > 0).map(exercise => exercise.name)))].sort();
}

// Keep exact names separate until a reviewed catalog provides exercise identity.
export function exerciseHistory(name: string): ExerciseHistoryEntry[] {
  const cleaned = cleanExerciseName(name);
  return read().filter(workout => workout.completedAt !== null)
    .sort((left, right) => right.day.localeCompare(left.day) ||
      right.completedAt!.localeCompare(left.completedAt!) || right.id.localeCompare(left.id))
    .flatMap(workout => workout.exercises.filter(exercise => exercise.name === cleaned && exercise.sets.length > 0)
      .map(exercise => ({ workoutId: workout.id, exerciseId: exercise.id, day: workout.day,
        sets: [...exercise.sets].sort((left, right) => left.position - right.position).map(set => ({ ...set })) }))).slice(0, 10);
}

export function exerciseProgress(name: string, endDay = localDay(), days: ProgressDays = 28) {
  const cleaned = cleanExerciseName(name);
  const range = progressRange(endDay, days);
  const rows: ProgressSet[] = [];
  for (const workout of read()) {
    if (workout.completedAt === null || workout.day < range.startDay || workout.day > range.endDay) continue;
    for (const exercise of workout.exercises) {
      if (exercise.name !== cleaned) continue;
      for (const set of exercise.sets) {
        if (rows.length >= MAX_PROGRESS_SETS) throw new Error('Progress data exceeds its read limit');
        rows.push({ workoutId: workout.id, day: workout.day, position: set.position, reps: set.reps, loadGrams: set.loadGrams });
      }
    }
  }
  return summarizeExerciseProgress(cleaned, endDay, days, rows);
}

function findWorkout(workouts: Workout[], id: string) {
  return workouts.find(workout => workout.id === id);
}

export function activeWorkout() {
  const draft = read().find(workout => workout.completedAt === null);
  return draft ? { id: draft.id, day: draft.day } : null;
}

export function activeWorkoutId() {
  return activeWorkout()?.id ?? null;
}

export function startWorkout(day = localDay()) {
  assertBrowserWriteAccess();
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  const workouts = read(true);
  const existing = workouts.find(workout => workout.completedAt === null);
  if (existing) return existing.id;
  const id = window.crypto.randomUUID();
  workouts.push({ id, day, startedAt: new Date().toISOString(), completedAt: null, exercises: [] });
  write(workouts);
  return id;
}

export function completedWorkouts(selectedDay?: string, page?: HistoryPage): WorkoutSummary[] {
  validateHistoryPage(page);
  const workouts = read();
  if (snapshot?.summaries) {
    const filtered = selectedDay === undefined ? snapshot.summaries : snapshot.summaries.filter(item => item.day === selectedDay);
    return page ? filtered.slice(page.offset, page.offset + page.limit) : [...filtered];
  }
  const completed: WorkoutSummary[] = [];
  for (const { id, day, completedAt, exercises } of workouts) {
    if (completedAt === null) continue;
    completed.push({
      id, day, completedAt,
      exerciseCount: exercises.filter(exercise => exercise.sets.length > 0).length,
      setCount: exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0),
    });
  }
  completed.sort((left, right) =>
    right.day.localeCompare(left.day) || right.completedAt.localeCompare(left.completedAt)
  );
  if (snapshot) snapshot.summaries = freeze(completed);
  const filtered = selectedDay === undefined ? completed : completed.filter(item => item.day === selectedDay);
  return page ? filtered.slice(page.offset, page.offset + page.limit) : [...filtered];
}

export function completedWorkoutCount(day?: string) { return completedWorkouts(day).length; }
export function trainingStats(endDay: string): TrainingStats {
  const all = completedWorkouts();
  const weeks = historyWeeks(endDay);
  for (const row of all) for (const week of weeks) if (row.day >= week.start && row.day <= week.end) { week.count++; week.sets += row.setCount; }
  return { workouts: all.length, sets: all.reduce((sum, row) => sum + row.setCount, 0), weeks };
}

export function readWorkout(id: string): Workout | null {
  const workout = findWorkout(read(), id);
  return workout ? JSON.parse(JSON.stringify(workout)) as Workout : null;
}

export function addExercise(workoutId: string, name: string): ExerciseLog {
  const workouts = read(true);
  const workout = findWorkout(workouts, workoutId);
  if (!workout) throw new Error('Workout not found');
  const exercise = { id: window.crypto.randomUUID(), name: cleanExerciseName(name), sets: [] };
  workout.exercises.push(exercise);
  write(workouts);
  return exercise;
}

export function changeWorkoutDay(id: string, day: string) {
  if (!isPastOrToday(day)) throw new Error('Invalid workout date');
  const workouts = read(true);
  const workout = findWorkout(workouts, id);
  if (!workout) throw new Error('Workout not found');
  workout.day = day;
  write(workouts);
}

export function renameExercise(workoutId: string, exerciseId: string, name: string) {
  const workouts = read(true);
  const exercise = findWorkout(workouts, workoutId)?.exercises.find(item => item.id === exerciseId);
  if (!exercise) throw new Error('Exercise not found');
  exercise.name = cleanExerciseName(name);
  write(workouts);
}

export function removeEmptyExercise(workoutId: string, exerciseId: string) {
  const workouts = read(true);
  const workout = findWorkout(workouts, workoutId);
  const exercise = workout?.exercises.find(item => item.id === exerciseId);
  if (!workout || !exercise || exercise.sets.length > 0) return false;
  workout.exercises = workout.exercises.filter(item => item.id !== exerciseId);
  write(workouts);
  return true;
}

export function readMacros(day: string): MacroTotals | undefined {
  const stored = window.localStorage.getItem('hypertrophyiq.preview.macros.' + day);
  return stored === null ? undefined : validateMacros(JSON.parse(stored));
}

function activityKey(day: string) {
  if (!isPastOrToday(day)) throw new Error('Invalid activity date');
  return 'hypertrophyiq.preview.activity.' + day;
}

export function readActivity(day: string): ManualActivity | undefined {
  const stored = window.localStorage.getItem(activityKey(day));
  return stored === null ? undefined : validateActivity(JSON.parse(stored));
}

export function saveActivity(day: string, readings: ManualActivity) {
  assertBrowserWriteAccess();
  window.localStorage.setItem(activityKey(day), JSON.stringify(validateActivity(readings)));
}

export function deleteActivity(day: string) {
  assertBrowserWriteAccess();
  window.localStorage.removeItem(activityKey(day));
}

export function saveMacros(day: string, readings: MacroTotals) {
  assertBrowserWriteAccess();
  if (!isPastOrToday(day)) throw new Error('Invalid nutrition date');
  window.localStorage.setItem('hypertrophyiq.preview.macros.' + day, JSON.stringify(validateMacros(readings)));
}

export function readGoals(): DailyGoals | undefined {
  const stored = window.localStorage.getItem('hypertrophyiq.preview.goals');
  return stored === null ? undefined : validateGoals(JSON.parse(stored));
}

export function saveGoals(targets: DailyGoals) {
  assertBrowserWriteAccess();
  window.localStorage.setItem('hypertrophyiq.preview.goals', JSON.stringify(validateGoals(targets)));
}

export function saveSet(workoutId: string, exerciseId: string, set: SetLog) {
  validateSet(set);
  const workouts = read(true);
  const exercise = findWorkout(workouts, workoutId)?.exercises.find(item => item.id === exerciseId);
  if (!exercise) throw new Error('Exercise not found');
  const index = exercise.sets.findIndex(item => item.position === set.position);
  const existing = exercise.sets[index];
  if (existing?.id && set.id && existing.id !== set.id) throw new Error('Set identity changed');
  const stableId = set.id ?? existing?.id ?? allocateSetId();
  if (workouts.some(workout => workout.exercises.some(item => item.sets.some(saved =>
    saved.id === stableId && saved !== existing)))) throw new Error('Duplicate set identity');
  const now = new Date().toISOString();
  const saved = { position: set.position, reps: set.reps, loadGrams: set.loadGrams, id: stableId,
    rir: set.rir ?? null, loggedAt: existing ? existing.loggedAt ?? null : now, updatedAt: now };
  if (index === -1) {
    exercise.sets.push(saved);
    exercise.sets.sort((left, right) => left.position - right.position);
  } else {
    exercise.sets[index] = saved;
  }
  write(workouts);
}

export function allocateSetId() { return window.crypto.randomUUID(); }

export function readWeightUnit(): WeightUnit {
  const stored = window.localStorage.getItem('hypertrophyiq.weight-unit.v1');
  return stored === null ? 'lb' : validateWeightUnit(stored);
}

export function saveWeightUnit(unit: WeightUnit) {
  assertBrowserWriteAccess();
  window.localStorage.setItem('hypertrophyiq.weight-unit.v1', validateWeightUnit(unit));
}

export function exportWorkouts() { return workoutExport(read(true), readRoutines()); }

function sameJSON(left: unknown, right: unknown) { return JSON.stringify(left) === JSON.stringify(right); }

/** Merge a validated export without replacing existing records. Re-imports are idempotent. */
export function importWorkouts(value: unknown) {
  assertBrowserWriteAccess();
  validateWorkoutExport(value);
  const incoming = value as WorkoutExport;
  const currentWorkouts = read(true);
  const currentRoutines = readRoutines();
  const workouts = [...currentWorkouts];
  const routines = [...currentRoutines];
  let sessions = 0;
  let importedRoutines = 0;
  for (const workout of incoming.sessions) {
    const existing = workouts.find(item => item.id === workout.id);
    if (existing) {
      if (!sameJSON(existing, workout)) throw new Error('A workout ID already exists with different data.');
      continue;
    }
    if (workout.completedAt === null && workouts.some(item => item.completedAt === null)) {
      throw new Error('Finish or discard the current workout before importing a draft.');
    }
    workouts.push(JSON.parse(JSON.stringify(workout)));
    sessions++;
  }
  for (const routine of incoming.routines) {
    const existing = routines.find(item => item.id === routine.id);
    if (existing) {
      if (!sameJSON(existing, routine)) throw new Error('A routine ID already exists with different data.');
      continue;
    }
    routines.push(JSON.parse(JSON.stringify(routine)));
    importedRoutines++;
  }
  const oldWorkouts = window.localStorage.getItem(storageKey);
  const oldRoutines = window.localStorage.getItem(routinesKey);
  try {
    write(workouts);
    window.localStorage.setItem(routinesKey, JSON.stringify(routines));
  } catch (error) {
    try {
      if (oldWorkouts === null) window.localStorage.removeItem(storageKey); else window.localStorage.setItem(storageKey, oldWorkouts);
      if (oldRoutines === null) window.localStorage.removeItem(routinesKey); else window.localStorage.setItem(routinesKey, oldRoutines);
      snapshot = undefined;
    } catch { /* Preserve the original failure; the adapter cannot guarantee storage recovery. */ }
    throw error;
  }
  return { sessions, routines: importedRoutines };
}

export function deleteAllWorkouts() { write([]); }

export function deleteSet(workoutId: string, exerciseId: string, position: number) {
  const workouts = read(true);
  const workout = findWorkout(workouts, workoutId);
  const exercise = workout?.exercises.find(item => item.id === exerciseId);
  const index = exercise?.sets.findIndex(set => set.position === position) ?? -1;
  if (!workout || !exercise || index === -1) return false;
  const setCount = workout.exercises.reduce((sum, item) => sum + item.sets.length, 0);
  if (workout.completedAt && setCount === 1) return false;
  exercise.sets.splice(index, 1);
  write(workouts);
  return true;
}

export function finishWorkout(id: string) {
  const workouts = read(true);
  const workout = findWorkout(workouts, id);
  if (!workout) return false;
  if (workout.completedAt) return true;
  if (!workout.exercises.some(exercise => exercise.sets.length > 0)) return false;
  workout.completedAt = new Date().toISOString();
  write(workouts);
  return true;
}

export function discardDraft(id: string) {
  const workouts = read();
  const remaining = workouts.filter(workout => workout.id !== id || workout.completedAt !== null);
  if (remaining.length !== workouts.length) write(remaining);
}

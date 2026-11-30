import type { DailyGoals, MacroTotals, ManualActivity } from './health-model';
import { cleanExerciseName, dayDate, localDay, type SetLog, type Workout, type TemplateSnapshot, type Routine, type WorkoutExport } from './workout-model';

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateTemplate(value: unknown): asserts value is TemplateSnapshot {
  if (!record(value) || typeof value.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value.id) ||
      !Number.isSafeInteger(value.version) || (value.version as number) < 1 ||
      typeof value.name !== 'string' || cleanExerciseName(value.name) !== value.name) {
    throw new Error('Invalid routine snapshot');
  }
}

export function validateRoutines(value: unknown): asserts value is Routine[] {
  if (!Array.isArray(value)) throw new Error('Invalid routines');
  const ids = new Set<string>();
  for (const routine of value) {
    validateTemplate(routine);
    if (Object.keys(routine).some(key => !['id', 'version', 'name', 'exercises'].includes(key)) ||
        ids.has(routine.id) || !Array.isArray((routine as Routine).exercises) ||
        (routine as Routine).exercises.length < 1 || (routine as Routine).exercises.length > 100 ||
        (routine as Routine).exercises.some(name => typeof name !== 'string' || cleanExerciseName(name) !== name)) {
      throw new Error('Invalid routine exercises');
    }
    ids.add(routine.id);
  }
}

export function validateSet(value: unknown): asserts value is SetLog {
  if (!record(value) || Object.keys(value).some(key => !['position', 'reps', 'loadGrams', 'id', 'rir', 'loggedAt', 'updatedAt'].includes(key)) ||
      !Number.isSafeInteger(value.position) || (value.position as number) < 1 ||
      !Number.isSafeInteger(value.reps) || (value.reps as number) < 1 ||
      (value.loadGrams !== null && (!Number.isSafeInteger(value.loadGrams) || (value.loadGrams as number) < 0))) {
    throw new Error('Invalid set data');
  }
  if (value.id !== undefined && (typeof value.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value.id))) {
    throw new Error('Invalid set identity');
  }
  if (value.rir !== undefined && value.rir !== null && (!Number.isSafeInteger(value.rir) || (value.rir as number) < 0)) {
    throw new Error('Invalid set RIR');
  }
  for (const key of ['loggedAt', 'updatedAt']) {
    const stamp = value[key];
    if (stamp !== undefined && stamp !== null && (typeof stamp !== 'string' || !Number.isFinite(Date.parse(stamp)))) {
      throw new Error('Invalid set timestamp');
    }
  }
}

function validateMetrics(value: unknown, goals: boolean): DailyGoals {
  const keys = goals ? ['steps', 'activeCalories', 'workoutMinutes', 'caloriesConsumed', 'proteinGrams', 'carbGrams', 'fatGrams'] :
    ['proteinGrams', 'carbGrams', 'fatGrams'];
  if (!record(value)) throw new Error('Invalid metric data');
  const result: Record<string, number> = {};
  for (const [key, amount] of Object.entries(value)) {
    if (!keys.includes(key) || typeof amount !== 'number' || !Number.isFinite(amount) ||
        amount > Number.MAX_SAFE_INTEGER || (goals ? amount <= 0 : amount < 0) ||
        (key === 'steps' && !Number.isSafeInteger(amount))) throw new Error('Invalid metric data');
    result[key] = amount;
  }
  return result;
}

export function validateActivity(value: unknown): ManualActivity {
  if (!record(value) || Object.keys(value).length === 0 ||
      Object.keys(value).some(key => !['steps', 'distanceMeters', 'activeCalories', 'workoutMinutes'].includes(key))) {
    throw new Error('Invalid activity data');
  }
  for (const [key, amount] of Object.entries(value)) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 ||
        amount > Number.MAX_SAFE_INTEGER || (key === 'steps' && !Number.isSafeInteger(amount))) {
      throw new Error('Invalid activity data');
    }
  }
  return value as ManualActivity;
}

export function validateMacros(value: unknown): MacroTotals { return validateMetrics(value, false); }
export function validateGoals(value: unknown): DailyGoals { return validateMetrics(value, true); }

// Persisted browser JSON is untrusted. Fail without rewriting or deleting damaged records.
export function validateWorkouts(value: unknown): asserts value is Workout[] {
  if (!Array.isArray(value)) throw new Error('Invalid preview workout data');
  const workoutIds = new Set<string>();
  const exerciseIds = new Set<string>();
  const setIds = new Set<string>();
  let drafts = 0;
  for (const workout of value) {
    if (!record(workout) || Object.keys(workout).some(key => !['id', 'day', 'completedAt', 'startedAt', 'template', 'exercises'].includes(key)) ||
        typeof workout.id !== 'string' || !workout.id || workoutIds.has(workout.id) ||
        typeof workout.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(workout.day) ||
        localDay(dayDate(workout.day)) !== workout.day || !Array.isArray(workout.exercises) ||
        (workout.completedAt !== null && (typeof workout.completedAt !== 'string' ||
          !Number.isFinite(Date.parse(workout.completedAt))))) throw new Error('Invalid preview workout data');
    workoutIds.add(workout.id);
    if (workout.template !== undefined && workout.template !== null) {
      validateTemplate(workout.template);
      if (Object.keys(workout.template).some(key => !['id', 'version', 'name'].includes(key))) throw new Error('Invalid routine snapshot fields');
    }
    if (workout.startedAt !== undefined && workout.startedAt !== null &&
        (typeof workout.startedAt !== 'string' || !Number.isFinite(Date.parse(workout.startedAt)))) {
      throw new Error('Invalid workout start timestamp');
    }
    if (workout.completedAt === null && ++drafts > 1) throw new Error('Multiple active workouts');
    for (const exercise of workout.exercises) {
      if (!record(exercise) || Object.keys(exercise).some(key => !['id', 'name', 'sets'].includes(key)) ||
          typeof exercise.id !== 'string' || !exercise.id || exerciseIds.has(exercise.id) ||
          typeof exercise.name !== 'string' || cleanExerciseName(exercise.name) !== exercise.name ||
          !Array.isArray(exercise.sets)) throw new Error('Invalid preview exercise data');
      exerciseIds.add(exercise.id);
      const positions = new Set<number>();
      for (const set of exercise.sets) {
        validateSet(set);
        if (set.id && setIds.has(set.id)) throw new Error('Duplicate set identity');
        if (set.id) setIds.add(set.id);
        if (positions.has(set.position)) throw new Error('Duplicate set position');
        positions.add(set.position);
      }
    }
    if (workout.completedAt !== null && !workout.exercises.some(exercise => exercise.sets.length > 0)) {
      throw new Error('Invalid completed workout');
    }
  }
}

export function validateWorkoutExport(value: unknown): asserts value is WorkoutExport {
  if (!record(value) || value.schemaVersion !== 2 || value.loadUnit !== 'g' ||
      typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) {
    throw new Error('This file is not a HypertrophyIQ workout export.');
  }
  validateWorkouts(value.sessions);
  validateRoutines(value.routines);
}

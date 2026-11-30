export type WorkoutSummary = {
  id: string;
  day: string;
  completedAt: string;
  exerciseCount: number;
  setCount: number;
};

export type WeightUnit = 'lb' | 'kg';
export type SetLog = {
  position: number; reps: number; loadGrams: number | null;
  id?: string; rir?: number | null; loggedAt?: string | null; updatedAt?: string | null;
};
export type TemplateSnapshot = { id: string; version: number; name: string };
export type Routine = TemplateSnapshot & { exercises: string[] };
export type PreviousExercise = { day: string; sets: SetLog[] };
export type ExerciseHistoryEntry = { workoutId: string; exerciseId: string; day: string; sets: SetLog[] };
export type ExerciseLog = { id: string; name: string; sets: SetLog[] };
export type Workout = {
  id: string;
  day: string;
  completedAt: string | null;
  startedAt?: string | null;
  template?: TemplateSnapshot | null;
  exercises: ExerciseLog[];
};
export type WorkoutExport = { schemaVersion: 2; exportedAt: string; loadUnit: 'g'; sessions: Workout[]; routines: Routine[] };

export function localDay(date = new Date()) {
  return String(date.getFullYear()).padStart(4, '0') + '-' +
    [date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

export function dayDate(day: string) {
  return new Date(day + 'T12:00:00');
}

export function displayDay(day: string, style: 'medium' | 'full' = 'medium') {
  return new Intl.DateTimeFormat(undefined, { dateStyle: style }).format(dayDate(day));
}

export function isPastOrToday(day: unknown): day is string {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    day <= localDay() && localDay(dayDate(day)) === day;
}

export function cleanExerciseName(name: string) {
  const cleaned = name.trim();
  if (!cleaned || cleaned.length > 60) throw new Error('Invalid exercise name');
  return cleaned;
}

export function parseSet(reps: string, weight: string, unit: WeightUnit = 'lb', rir = '') {
  const parsedReps = Number(reps);
  if (!/^\d+$/.test(reps.trim()) || !Number.isSafeInteger(parsedReps) || parsedReps < 1) {
    return { error: 'Enter reps as a whole number greater than zero.', field: 'reps' } as const;
  }
  if (unit !== 'lb' && unit !== 'kg') return { error: 'Choose pounds or kilograms.', field: 'weight' } as const;
  const load = weight.trim().replace(',', '.');
  const grams = load ? Math.round(Number(load) * (unit === 'kg' ? 1000 : 453.59237)) : null;
  if (grams !== null && (!/^(?:\d+\.?\d*|\.\d+)$/.test(load) || !Number.isSafeInteger(grams))) {
    return { error: 'Enter a weight of zero or more, or leave it blank.', field: 'weight' } as const;
  }
  const effort = rir.trim() ? Number(rir) : null;
  if (effort !== null && (!/^\d+$/.test(rir.trim()) || !Number.isSafeInteger(effort))) {
    return { error: 'Enter RIR as a whole number of zero or more, or leave it blank.', field: 'rir' } as const;
  }
  return { value: { reps: parsedReps, loadGrams: grams, rir: effort } } as const;
}

export function poundsText(grams: number | null) {
  return weightText(grams, 'lb');
}

export function weightText(grams: number | null, unit: WeightUnit) {
  return grams === null ? '' : String(Math.round(grams / (unit === 'kg' ? 1000 : 453.59237) * 100) / 100);
}

export function validateWeightUnit(value: unknown): WeightUnit {
  if (value !== 'lb' && value !== 'kg') throw new Error('Invalid weight unit');
  return value;
}

export function workoutExport(sessions: Workout[], routines: Routine[] = []) {
  return { schemaVersion: 2, exportedAt: new Date().toISOString(), loadUnit: 'g', sessions, routines };
}

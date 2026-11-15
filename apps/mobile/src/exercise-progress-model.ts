import { validateSet } from './data-validation';
import { cleanExerciseName, isPastOrToday } from './workout-model';

export const MAX_PROGRESS_SETS = 100_000;
export type ProgressDays = 28 | 84;
export type ProgressSet = { workoutId: string; day: string; position: number; reps: number; loadGrams: number | null };
export type ProgressTotals = {
  workouts: number; sets: number; totalReps: number | null; recordedLoadSets: number;
  highestLoadGrams: number | null; recordedVolumeGrams: number | null;
};
export type ExerciseProgress = {
  name: string; startDay: string; endDay: string; days: ProgressDays; totals: ProgressTotals;
  weeks: (ProgressTotals & { startDay: string; endDay: string })[];
};

const dayMilliseconds = 86400000;
function shift(day: string, offset: number) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  const result = date.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) throw new Error('Unsupported progress date');
  return result;
}
export function progressRange(endDay: unknown, days: unknown): { startDay: string; endDay: string; days: ProgressDays } {
  if (!isPastOrToday(endDay) || (days !== 28 && days !== 84)) throw new Error('Invalid progress range');
  return { startDay: shift(endDay, 1 - days), endDay, days };
}
function add(left: number | null, right: number | null) {
  if (left === null || right === null) return null;
  const result = left + right;
  return Number.isSafeInteger(result) ? result : null;
}
function accumulator() {
  const workouts = new Set<string>();
  const totals: ProgressTotals = { workouts: 0, sets: 0, totalReps: 0, recordedLoadSets: 0, highestLoadGrams: null, recordedVolumeGrams: 0 };
  return {
    include(row: ProgressSet) {
      workouts.add(row.workoutId); totals.sets++;
      totals.totalReps = add(totals.totalReps, row.reps);
      if (row.loadGrams !== null) {
        totals.recordedLoadSets++;
        totals.highestLoadGrams = Math.max(totals.highestLoadGrams ?? 0, row.loadGrams);
        const volume = row.loadGrams * row.reps;
        totals.recordedVolumeGrams = add(totals.recordedVolumeGrams, Number.isSafeInteger(volume) ? volume : null);
      }
    },
    result(): ProgressTotals {
      return { ...totals, workouts: workouts.size,
        recordedVolumeGrams: totals.recordedLoadSets ? totals.recordedVolumeGrams : null };
    },
  };
}

export function summarizeExerciseProgress(name: string, endDay: string, days: ProgressDays, rows: readonly ProgressSet[]): ExerciseProgress {
  const range = progressRange(endDay, days);
  const cleaned = cleanExerciseName(name);
  if (!Array.isArray(rows) || rows.length > MAX_PROGRESS_SETS) throw new Error('Progress data exceeds its read limit');
  const total = accumulator();
  const rangeStartMs = Date.parse(range.startDay + 'T12:00:00Z');
  const weeks = Array.from({ length: days / 7 }, (_, index) => ({
    startDay: shift(range.startDay, index * 7), endDay: shift(range.startDay, index * 7 + 6), values: accumulator(),
  }));
  for (const row of rows) {
    const rowTimestamp = typeof row?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.day)
      ? Date.parse(row.day + 'T12:00:00Z') : Number.NaN;
    if (!row || typeof row.workoutId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(row.workoutId) ||
        !Number.isFinite(rowTimestamp) || new Date(rowTimestamp).toISOString().slice(0, 10) !== row.day) {
      throw new Error('Invalid progress record');
    }
    validateSet({ position: row.position, reps: row.reps, loadGrams: row.loadGrams });
    if (row.day < range.startDay || row.day > range.endDay) continue;
    const index = Math.floor((rowTimestamp - rangeStartMs) / (dayMilliseconds * 7));
    total.include(row); weeks[index].values.include(row);
  }
  return { name: cleaned, ...range, totals: total.result(),
    weeks: weeks.map(({ startDay, endDay, values }) => ({ startDay, endDay, ...values.result() })) };
}

import AppleHealthKit from 'react-native-health';
import type { ManualActivity } from './health-model';
import { validateActivity } from './data-validation';
import { dayDate, isPastOrToday } from './workout-model';
import { validateWatchDetails, validateWatchMetrics, type HealthReadResult, type WatchDetails, type WatchMetrics } from './health-import-model';

type HealthValue = { value?: unknown; start?: unknown; end?: unknown; startDate?: unknown; endDate?: unknown; sourceName?: unknown; activityName?: unknown };
type Query = (options: Record<string, unknown>, callback: (error: unknown, result: unknown) => void) => void;

function query(method: Query, options: Record<string, unknown>): Promise<unknown> {
  return new Promise((resolve, reject) => method(options, (error, result) => error ? reject(new Error('Apple Health could not read this date.')) : resolve(result)));
}

function positive(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= Number.MAX_SAFE_INTEGER ? value : undefined;
}

function nonnegative(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER ? value : undefined;
}

function total(value: unknown): number | undefined {
  const amount = nonnegative((value as HealthValue)?.value);
  if (amount === undefined) throw new Error('Apple Health returned an invalid reading.');
  return positive(amount);
}

function sumSamples(value: unknown): number | undefined {
  if (!Array.isArray(value) || value.length > 2000) throw new Error('Apple Health returned too many readings for this date.');
  if (!value.length) return undefined;
  let sum = 0;
  for (const entry of value as HealthValue[]) {
    const amount = nonnegative(entry?.value);
    if (amount === undefined) throw new Error('Apple Health returned an invalid reading.');
    sum += amount;
  }
  return positive(sum);
}

function samples(value: unknown): HealthValue[] {
  if (!Array.isArray(value) || value.length > 2000) throw new Error('Apple Health returned too many readings for this date.');
  return value as HealthValue[];
}
function latest(value: unknown, maximum: number, scale = 1): { value: number; observedAt: string; sourceName?: string } | undefined {
  const rows = samples(value);
  let chosen: { time: number; value: number; observedAt: string; sourceName?: string } | undefined;
  for (const row of rows) {
    const amount = positive(row?.value);
    const timestamp = row?.endDate ?? row?.end;
    const time = typeof timestamp === 'string' ? Date.parse(timestamp) : NaN;
    if (amount === undefined || !Number.isFinite(time) || amount * scale > maximum) throw new Error('Apple Health returned an invalid reading.');
    if (!chosen || time > chosen.time) chosen = { time, value: amount * scale, observedAt: new Date(time).toISOString(),
      ...(typeof row.sourceName === 'string' && row.sourceName.length <= 80 ? { sourceName: row.sourceName } : {}) };
  }
  return chosen && { value: chosen.value, observedAt: chosen.observedAt,
    ...(chosen.sourceName ? { sourceName: chosen.sourceName } : {}) };
}
function sleepDuration(value: unknown, day: Date): number | undefined {
  const intervals: [number, number][] = [];
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  for (const row of samples(value)) {
    if (!['ASLEEP', 'CORE', 'DEEP', 'REM'].includes(String(row?.value))) continue;
    const startTime = row.startDate ?? row.start;
    const endTime = row.endDate ?? row.end;
    const from = typeof startTime === 'string' ? Date.parse(startTime) : NaN;
    const to = typeof endTime === 'string' ? Date.parse(endTime) : NaN;
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) throw new Error('Apple Health returned an invalid sleep sample.');
    // Attribute a night to its wake date; exclude in-bed and awake samples.
    if (to > day.getTime() && to <= dayEnd) intervals.push([from, to]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let end = 0, total = 0;
  for (const [from, to] of intervals) { total += Math.max(0, to - Math.max(from, end)); end = Math.max(end, to); }
  return total ? Math.round(total / 60000) : undefined;
}

export async function connectAppleHealth(): Promise<void> {
  const available = await new Promise<boolean>(resolve => AppleHealthKit.isAvailable((_error, result) => resolve(Boolean(result))));
  if (!available) throw new Error('Apple Health is unavailable on this device or build.');
  const permissions = AppleHealthKit.Constants.Permissions;
  await new Promise<void>((resolve, reject) => AppleHealthKit.initHealthKit({ permissions: {
    read: [permissions.Steps, permissions.DistanceWalkingRunning, permissions.ActiveEnergyBurned, permissions.Workout,
      permissions.HeartRate, permissions.RestingHeartRate, permissions.WalkingHeartRateAverage, permissions.HeartRateVariability,
      permissions.SleepAnalysis, permissions.AppleStandTime, permissions.AppleExerciseTime,
      permissions.FlightsClimbed, permissions.OxygenSaturation],
    write: [],
  } }, error => error ? reject(new Error('Apple Health access could not be requested.')) : resolve()));
}

export async function importAppleHealthDay(day: string): Promise<HealthReadResult> {
  await connectAppleHealth();
  return readAppleHealthDay(day);
}

export async function readAppleHealthDay(day: string): Promise<HealthReadResult> {
  if (!isPastOrToday(day)) throw new Error('Choose a valid date before importing Apple Health.');

  // A local calendar day is required: UTC midnight can select the previous date on the phone.
  const selected = dayDate(day);
  const start = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  const options = { startDate: start.toISOString(), endDate: end.toISOString() };
  const unavailable: string[] = [];
  async function optional(name: string, promise: Promise<unknown>): Promise<unknown | undefined> {
    try { return await promise; } catch { unavailable.push(name); return undefined; }
  }
  const [stepResult, distanceResult, energyResult, workoutResult] = await Promise.all([
    optional('steps', query(AppleHealthKit.getStepCount.bind(AppleHealthKit) as Query, { date: start.toISOString() })),
    optional('distance', query(AppleHealthKit.getDistanceWalkingRunning.bind(AppleHealthKit) as Query, { date: start.toISOString(), unit: 'meter' })),
    optional('active energy', query(AppleHealthKit.getActiveEnergyBurned.bind(AppleHealthKit) as Query, options)),
    optional('workouts', query(AppleHealthKit.getSamples.bind(AppleHealthKit) as Query, {
      startDate: new Date(start.getTime() - 86400000).toISOString(), endDate: options.endDate,
      type: 'Workout', limit: 2001,
    })),
  ]);
  if (workoutResult !== undefined && (!Array.isArray(workoutResult) || workoutResult.length > 2000)) throw new Error('Apple Health returned too many workouts for this date.');
  const steps = stepResult === undefined ? undefined : total(stepResult);
  const distanceMeters = distanceResult === undefined ? undefined : total(distanceResult);
  const activeCalories = energyResult === undefined ? undefined : sumSamples(energyResult);
  const intervals: [number, number][] = [];
  for (const workout of (workoutResult ?? []) as HealthValue[]) {
    const from = typeof workout?.start === 'string' ? Date.parse(workout.start) : NaN;
    const to = typeof workout?.end === 'string' ? Date.parse(workout.end) : NaN;
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) throw new Error('Apple Health returned an invalid workout.');
    const clippedStart = Math.max(from, start.getTime());
    const clippedEnd = Math.min(to, end.getTime());
    if (clippedEnd > clippedStart) intervals.push([clippedStart, clippedEnd]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let workoutMillis = 0;
  let coveredUntil = start.getTime();
  for (const [from, to] of intervals) {
    workoutMillis += Math.max(0, to - Math.max(from, coveredUntil));
    coveredUntil = Math.max(coveredUntil, to);
  }
  const readings: ManualActivity = {};
  if (steps !== undefined) readings.steps = steps;
  if (distanceMeters !== undefined) readings.distanceMeters = distanceMeters;
  if (activeCalories !== undefined) readings.activeCalories = activeCalories;
  if (workoutMillis > 0) readings.workoutMinutes = Math.round(workoutMillis / 6000) / 10;
  const sleepStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
  const [heart, resting, walking, variability, sleep, standing, exercise, flights, oxygen] = await Promise.all([
    optional('heart rate', query(AppleHealthKit.getHeartRateSamples.bind(AppleHealthKit) as Query, { ...options, limit: 2001 })),
    optional('resting heart rate', query(AppleHealthKit.getRestingHeartRateSamples.bind(AppleHealthKit) as Query, { ...options, limit: 2001 })),
    optional('walking heart rate', query(AppleHealthKit.getWalkingHeartRateAverage.bind(AppleHealthKit) as Query, { ...options, limit: 2001 })),
    optional('heart rate variability', query(AppleHealthKit.getHeartRateVariabilitySamples.bind(AppleHealthKit) as Query, { ...options, limit: 2001 })),
    optional('sleep', query(AppleHealthKit.getSleepSamples.bind(AppleHealthKit) as Query, { startDate: sleepStart.toISOString(), endDate: options.endDate, limit: 2001 })),
    optional('stand time', query(AppleHealthKit.getAppleStandTime.bind(AppleHealthKit) as Query, { ...options, unit: 'minute' })),
    optional('exercise time', query(AppleHealthKit.getAppleExerciseTime.bind(AppleHealthKit) as Query, { ...options, unit: 'minute' })),
    optional('flights climbed', query(AppleHealthKit.getFlightsClimbed.bind(AppleHealthKit) as Query, { date: start.toISOString() })),
    optional('blood oxygen', query(AppleHealthKit.getOxygenSaturationSamples.bind(AppleHealthKit) as Query, { ...options, limit: 2001 })),
  ]);
  const watch: WatchMetrics = {};
  const details: WatchDetails = {};
  function record(key: keyof WatchDetails, result: ReturnType<typeof latest>) {
    if (result) { watch[key] = result.value; details[key] = { observedAt: result.observedAt,
      ...(result.sourceName ? { sourceName: result.sourceName } : {}) }; }
  }
  if (heart !== undefined) record('heartRateBpm', latest(heart, 300));
  if (resting !== undefined) record('restingHeartRateBpm', latest(resting, 300));
  if (walking !== undefined) record('walkingHeartRateBpm', latest(walking, 300));
  if (variability !== undefined) record('hrvMs', latest(variability, 1000, 1000));
  watch.sleepMinutes = sleep === undefined ? undefined : sleepDuration(sleep, start);
  watch.standMinutes = standing === undefined ? undefined : sumSamples(standing);
  watch.exerciseMinutes = exercise === undefined ? undefined : sumSamples(exercise);
  watch.flightsClimbed = flights === undefined ? undefined : total(flights);
  if (oxygen !== undefined) record('oxygenPercent', latest(oxygen, 100, 100));
  for (const key of Object.keys(watch) as (keyof WatchMetrics)[]) if (watch[key] === undefined) delete watch[key];
  if (!Object.keys(readings).length && !Object.keys(watch).length)
    throw new Error('Apple Health returned no readings for this date. Check its data and read access, then retry.');
  return { readings: Object.keys(readings).length ? validateActivity(readings) : {}, watch: validateWatchMetrics(watch),
    details: validateWatchDetails(details), unavailable };
}

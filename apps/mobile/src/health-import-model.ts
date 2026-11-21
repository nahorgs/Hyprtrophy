import type { ManualActivity } from './health-model';
import { validateActivity } from './data-validation';
import { isPastOrToday } from './workout-model';

export type WatchMetrics = {
  heartRateBpm?: number; restingHeartRateBpm?: number; walkingHeartRateBpm?: number; hrvMs?: number;
  sleepMinutes?: number; standMinutes?: number; exerciseMinutes?: number; flightsClimbed?: number; oxygenPercent?: number;
};
export type WatchDetailKey = 'heartRateBpm' | 'restingHeartRateBpm' | 'walkingHeartRateBpm' | 'hrvMs' | 'oxygenPercent';
export type WatchDetails = Partial<Record<WatchDetailKey, { observedAt: string; sourceName?: string }>>;
export type HealthImport = { readings: ManualActivity; watch: WatchMetrics; details: WatchDetails };
export type HealthSnapshot = HealthImport & { ownerId: string; day: string; importedAt: string };
export type HealthReadResult = HealthImport & { unavailable: string[] };
const watchLimits: Record<keyof WatchMetrics, number> = {
  heartRateBpm: 300, restingHeartRateBpm: 300, walkingHeartRateBpm: 300, hrvMs: 1000,
  sleepMinutes: 1440, standMinutes: 1440, exerciseMinutes: 1440, flightsClimbed: 1000, oxygenPercent: 100,
};
export function validateWatchMetrics(value: unknown): WatchMetrics {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Apple Health watch readings');
  const input = value as Record<string, unknown>;
  const output: WatchMetrics = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!(key in watchLimits) || typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0 || raw > watchLimits[key as keyof WatchMetrics])
      throw new Error('Invalid Apple Health watch reading');
    output[key as keyof WatchMetrics] = raw;
  }
  return output;
}
const detailKeys = ['heartRateBpm', 'restingHeartRateBpm', 'walkingHeartRateBpm', 'hrvMs', 'oxygenPercent'];
export function validateWatchDetails(value: unknown): WatchDetails {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Apple Health sample details');
  const details: WatchDetails = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!detailKeys.includes(key) || !raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid Apple Health sample details');
    const item = raw as Record<string, unknown>;
    if (Object.keys(item).some(field => !['observedAt', 'sourceName'].includes(field)) ||
      typeof item.observedAt !== 'string' || !Number.isFinite(Date.parse(item.observedAt)) ||
      (item.sourceName !== undefined && (typeof item.sourceName !== 'string' || item.sourceName.length > 80)))
      throw new Error('Invalid Apple Health sample details');
    details[key as WatchDetailKey] = { observedAt: item.observedAt,
      ...(item.sourceName ? { sourceName: item.sourceName } : {}) };
  }
  return details;
}
const ownerPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function validateHealthSnapshot(value: unknown): HealthSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Apple Health import');
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some(key => !['ownerId', 'day', 'readings', 'watch', 'details', 'importedAt'].includes(key)) ||
      typeof row.ownerId !== 'string' || !ownerPattern.test(row.ownerId) ||
      typeof row.day !== 'string' || !isPastOrToday(row.day) ||
      typeof row.importedAt !== 'string' || !Number.isFinite(Date.parse(row.importedAt))) {
    throw new Error('Invalid Apple Health import');
  }
  const readings = row.readings && typeof row.readings === 'object' && !Array.isArray(row.readings) &&
    Object.keys(row.readings).length === 0 ? {} : validateActivity(row.readings);
  const watch = validateWatchMetrics(row.watch);
  const details = validateWatchDetails(row.details ?? {});
  if (Object.keys(details).some(key => watch[key as WatchDetailKey] === undefined)) throw new Error('Invalid Apple Health sample details');
  if (!Object.keys(readings).length && !Object.keys(watch).length) throw new Error('Empty Apple Health import');
  return { ownerId: row.ownerId, day: row.day, readings, watch, details, importedAt: row.importedAt };
}

// A partial or revoked HealthKit read must never erase previously saved fields.
export function mergeHealthImport(previous: HealthSnapshot | undefined, incoming: HealthReadResult,
  ownerId: string, day: string, importedAt: string): HealthSnapshot {
  return validateHealthSnapshot({ ownerId, day,
    readings: { ...previous?.readings, ...incoming.readings },
    watch: { ...previous?.watch, ...incoming.watch },
    details: { ...previous?.details, ...incoming.details }, importedAt });
}

export function importDays(endDay: string, count: number): string[] {
  if (!isPastOrToday(endDay) || !Number.isSafeInteger(count) || count < 1 || count > 365)
    throw new Error('Invalid Apple Health import range');
  const end = new Date(endDay + 'T12:00:00');
  const days: string[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    const date = new Date(end.getFullYear(), end.getMonth(), end.getDate() - offset, 12);
    days.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
  }
  return days;
}

// Manual readings take precedence for each field; source copy names both when mixed.
export function combineActivity(manual?: ManualActivity, imported?: ManualActivity) {
  if (imported && !Object.keys(imported).length) imported = undefined;
  if (!manual && !imported) return undefined;
  const importedVisible = imported && Object.keys(imported).some(key => manual?.[key as keyof ManualActivity] === undefined);
  return { ...imported, ...manual, source: manual && importedVisible ? 'Manual entry + Apple Health' :
    manual ? 'Manual entry' : 'Apple Health' };
}

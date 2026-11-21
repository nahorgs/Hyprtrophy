import { importDays, mergeHealthImport, type HealthReadResult, type HealthSnapshot } from './health-import-model';

export type ImportProgress = { checked: number; total: number; saved: number; skipped: number; noData: number; partial: number; stopped: boolean };
export type ImportPorts = {
  connect(): Promise<void>;
  read(day: string): Promise<HealthReadResult>;
  existing(ownerId: string, day: string): HealthSnapshot | undefined;
  save(snapshot: HealthSnapshot): void;
  shouldStop(): boolean;
  onProgress(progress: ImportProgress): void;
  now(): string;
};

export async function runHealthImport(ownerId: string, endDay: string, count: number, ports: ImportPorts): Promise<ImportProgress> {
  const days = importDays(endDay, count);
  const progress: ImportProgress = { checked: 0, total: days.length, saved: 0, skipped: 0, noData: 0, partial: 0, stopped: false };
  await ports.connect();
  for (const day of days) {
    if (ports.shouldStop()) { progress.stopped = true; break; }
    const previous = ports.existing(ownerId, day);
    if (count > 1 && previous) {
      progress.skipped++;
    } else {
      try {
        const incoming = await ports.read(day);
        if (ports.shouldStop()) { progress.stopped = true; break; }
        const snapshot = mergeHealthImport(previous, incoming, ownerId, day, ports.now());
        ports.save(snapshot);
        progress.saved++;
        if (incoming.unavailable.length || (previous &&
          (Object.keys(previous.readings).some(key => incoming.readings[key as keyof typeof incoming.readings] === undefined) ||
           Object.keys(previous.watch).some(key => incoming.watch[key as keyof typeof incoming.watch] === undefined)))) progress.partial++;
      } catch (cause) {
        if (cause instanceof Error && cause.message.startsWith('Apple Health returned no readings')) progress.noData++;
        else throw cause;
      }
    }
    progress.checked++;
    ports.onProgress({ ...progress });
  }
  return progress;
}

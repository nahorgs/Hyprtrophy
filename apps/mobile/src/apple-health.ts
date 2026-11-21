import type { HealthReadResult } from './health-import-model';

export async function connectAppleHealth(): Promise<void> {
  throw new Error('Apple Health is available in an installed iOS build.');
}
export async function readAppleHealthDay(_day: string): Promise<HealthReadResult> {
  throw new Error('Apple Health is available in an installed iOS build.');
}
export async function importAppleHealthDay(_day: string): Promise<HealthReadResult> {
  throw new Error('Apple Health is available in an installed iOS build.');
}

import { dayDate, isPastOrToday, localDay } from './workout-model';
export type HistoryPage = { offset: number; limit: number };
export function validateHistoryPage(page?: HistoryPage) {
  if (page && (!Number.isSafeInteger(page.offset) || page.offset < 0 || !Number.isSafeInteger(page.limit) || page.limit < 1 || page.limit > 100)) throw new Error('Invalid history page');
  return page;
}
export function historyWeeks(endDay: string) {
  if (!isPastOrToday(endDay)) throw new Error('Invalid history date');
  const shift = (offset: number) => { const date = dayDate(endDay); date.setDate(date.getDate() + offset); return localDay(date); };
  return Array.from({ length: 4 }, (_, index) => ({ start: shift(-27 + index * 7), end: shift(-21 + index * 7), count: 0, sets: 0 }));
}
export type TrainingStats = { workouts: number; sets: number; weeks: ReturnType<typeof historyWeeks> };

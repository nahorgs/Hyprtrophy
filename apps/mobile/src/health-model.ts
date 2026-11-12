export type MacroTotals = { proteinGrams?: number; carbGrams?: number; fatGrams?: number };
export type DailyGoals = MacroTotals & { steps?: number; activeCalories?: number; workoutMinutes?: number };

export function caloriesFromMacros(macros?: MacroTotals): number | undefined {
  const values = [macros?.proteinGrams, macros?.carbGrams, macros?.fatGrams];
  if (!values.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0)) return undefined;
  return Math.round(values[0]! * 4 + values[1]! * 4 + values[2]! * 9);
}

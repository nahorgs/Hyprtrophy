export type MacroTotals = { proteinGrams?: number; carbGrams?: number; fatGrams?: number };
export type DailyGoals = MacroTotals & { steps?: number; activeCalories?: number; workoutMinutes?: number; caloriesConsumed?: number };
export type ManualActivity = { steps?: number; distanceMeters?: number; activeCalories?: number; workoutMinutes?: number };

export function caloriesFromMacros(macros?: MacroTotals): number | undefined {
  const values = [macros?.proteinGrams, macros?.carbGrams, macros?.fatGrams];
  if (!values.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0)) return undefined;
  const total = Math.round(values[0]! * 4 + values[1]! * 4 + values[2]! * 9);
  return Number.isSafeInteger(total) ? total : undefined;
}

export function calorieGoalProgress(value?: number, goal?: number) {
  const valid = typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
  const target = typeof goal === 'number' && Number.isFinite(goal) && goal > 0 && goal <= Number.MAX_SAFE_INTEGER ? goal : undefined;
  const ratio = valid && target !== undefined ? value / target * 100 : undefined;
  return { goal: target, remaining: valid && target !== undefined ? target - value : undefined,
    percentage: ratio !== undefined && Number.isFinite(ratio) ? Math.floor(ratio) : undefined };
}

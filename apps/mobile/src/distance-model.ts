export type DistanceUnit = 'mi' | 'km';
export const distanceUnitKey = 'hypertrophyiq.distance-unit.v1';
export const metersPerMile = 1609.344;

export function validateDistanceUnit(value: unknown): DistanceUnit {
  if (value !== 'mi' && value !== 'km') throw new Error('Invalid distance unit');
  return value;
}

export function parseDistanceUnit(value: unknown): DistanceUnit {
  return value === null ? 'mi' : validateDistanceUnit(value);
}

export function distanceReading(meters: unknown, unit?: DistanceUnit) {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters < 0) {
    return { text: 'Distance not recorded', spoken: 'Distance not recorded' };
  }
  if (!unit) return { text: 'Loading distance unit…', spoken: 'Loading distance unit' };
  validateDistanceUnit(unit);
  const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(meters / (unit === 'mi' ? metersPerMile : 1000));
  return { text: amount + ' ' + unit + ' traveled', spoken: 'Distance traveled, ' + amount + (unit === 'mi' ? ' miles' : ' kilometers') };
}

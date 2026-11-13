export const profileKey = 'hypertrophyiq.profile.v1';
export const trainingGoals = ['Build muscle', 'Get stronger', 'General fitness'] as const;
export const experienceLevels = ['New to training', 'Some experience', 'Experienced'] as const;
export type UserProfile = {
  version: 1; name: string; birthDate: string; heightCm: string; weightKg: string;
  goal: string; experience: string; daysPerWeek: string; equipment: string; considerations: string;
  heightUnit: 'cm' | 'ft-in'; bodyWeightUnit: 'kg' | 'lb';
};
export const defaultProfile: UserProfile = {
  version: 1, name: 'Rohan', birthDate: '', heightCm: '', weightKg: '', goal: '', experience: '', daysPerWeek: '', equipment: '', considerations: '', heightUnit: 'cm', bodyWeightUnit: 'kg',
};
export function validateProfile(input: unknown): UserProfile {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid profile.');
  const p = input as Record<string, unknown>;
  if (p.version !== 1) throw new Error('Unsupported profile version.');
  const limits = { name: 60, birthDate: 10, heightCm: 8, weightKg: 8, goal: 40, experience: 40, daysPerWeek: 1, equipment: 300, considerations: 500 };
  const result = { version: 1 } as UserProfile;
  if (p.heightUnit !== undefined && !['cm', 'ft-in'].includes(p.heightUnit as string)) throw new Error('Choose cm or feet and inches.');
  if (p.bodyWeightUnit !== undefined && !['kg', 'lb'].includes(p.bodyWeightUnit as string)) throw new Error('Choose kg or lb.');
  result.heightUnit = (p.heightUnit ?? 'cm') as UserProfile['heightUnit'];
  result.bodyWeightUnit = (p.bodyWeightUnit ?? 'kg') as UserProfile['bodyWeightUnit'];
  for (const [key, limit] of Object.entries(limits)) {
    const value = p[key];
    if (typeof value !== 'string' || value.length > limit || /[\u0000-\u001f\u007f]/.test(value)) throw new Error('Invalid ' + key + '.');
    (result as unknown as Record<string, unknown>)[key] = value.trim();
  }
  if (!result.name) throw new Error('Enter your name.');
  if (result.birthDate) {
    const date = new Date(result.birthDate + 'T12:00:00');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(result.birthDate) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== result.birthDate || date > new Date() || result.birthDate < '1900-01-01') throw new Error('Use a valid birth date in YYYY-MM-DD format.');
  }
  for (const [key, max] of [['heightCm', 300], ['weightKg', 600]] as const) {
    const value = result[key];
    if (value && (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0 || Number(value) > max)) throw new Error(key === 'heightCm' ? 'Enter a height above 0 and up to 300 cm.' : 'Enter a weight above 0 and up to 600 kg.');
  }
  if (result.goal && !(trainingGoals as readonly string[]).includes(result.goal)) throw new Error('Choose a listed training goal.');
  if (result.experience && !(experienceLevels as readonly string[]).includes(result.experience)) throw new Error('Choose a listed experience level.');
  if (result.daysPerWeek && !/^[1-7]$/.test(result.daysPerWeek)) throw new Error('Choose between 1 and 7 training days.');
  return result;
}
export function parseProfile(raw: string | null) {
  return raw === null ? { ...defaultProfile } : validateProfile(JSON.parse(raw));
}
export function greetingPeriod(hour: number): 'morning' | 'afternoon' | 'evening' {
  const current = Number.isFinite(hour) && hour >= 0 && hour < 24 ? hour : 12;
  return current >= 5 && current < 12 ? 'morning' : current >= 12 && current < 17 ? 'afternoon' : 'evening';
}

export function profileGreeting(name: string, hour = new Date().getHours()) {
  return 'Good ' + greetingPeriod(hour) + ', ' + name + '!';
}

export function displayBirthDate(iso: string) { return iso ? iso.split('-').reverse().join('-') : 'DD-MM-YYYY'; }
export function displayMeasurement(value: string, unit: 'cm' | 'ft-in' | 'kg' | 'lb') {
  if (!value) return 'Not set';
  const amount = Number(value);
  const format = (n: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(n);
  if (unit === 'ft-in') {
    const tenths = Math.round(amount / 2.54 * 10);
    return Math.floor(tenths / 120) + ' ft ' + format(tenths % 120 / 10) + ' in';
  }
  return format(unit === 'lb' ? amount / 0.45359237 : amount) + ' ' + unit;
}
export function canonicalMeasurement(amount: number, unit: 'cm' | 'ft-in' | 'kg' | 'lb') {
  const converted = amount * (unit === 'lb' ? 0.45359237 : unit === 'ft-in' ? 2.54 : 1);
  return String(Math.round(converted * 100) / 100);
}
export function measurementParts(value: string, unit: 'cm' | 'ft-in' | 'kg' | 'lb') {
  const amount = Number(value || 0);
  const displayed = unit === 'lb' ? amount / 0.45359237 : unit === 'ft-in' ? amount / 2.54 : amount;
  if (unit === 'ft-in') {
    const inches = Math.round(displayed);
    return { whole: String(Math.floor(inches / 12)), part: String(inches % 12) };
  }
  const tenths = Math.round(displayed * 10);
  return { whole: String(Math.floor(tenths / 10)), part: String(tenths % 10) };
}

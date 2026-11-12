export type AppearancePreference = 'system' | 'light' | 'dark';
export const appearanceKey = 'hypertrophyiq.appearance.v1';

export function parseAppearance(value: unknown): AppearancePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

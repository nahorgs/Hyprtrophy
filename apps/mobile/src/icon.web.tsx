import type { IconName } from './icon';
import { nutrientPaths } from './nutrient-icons';

const paths: Record<IconName, string> = {
  today: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  activity: 'M2 12h5l3-7 4 14 3-7h5',
  nutrition: 'M5 3v7m3-7v7m3-7v7m-6 0c0 2 1 3 3 3s3-1 3-3m-3 3v8m10 0V3c-3 2-4 6-4 10h4',
  workouts: 'M5 7h3v10H5z M16 7h3v10h-3z M8 12h8 M2 10v4 M22 10v4 M2 12h3 M19 12h3',
  add: 'M12 5v14 M5 12h14',
  resume: 'M8 5l11 7-11 7z',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 3v4 M17 3v4 M3 10h18',
  next: 'M9 6l6 6-6 6',
  steps: 'M13 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M7 21l4-7 3 3v4 M6 12l3-4h4l2 5h4 M12 8l-1 6',
  flame: 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-6 4-8 0 4 2 5 2 5s3-4 1-10z',
  energy: 'M13 2L5 13h6l-1 9 9-13h-6z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',
  protein: 'M13 2L5 13h6l-1 9 9-13h-6z',
  carbs: 'M20 3C8 2 2 8 5 15c3 7 15 4 15-12z M4 21L15 9',
  fat: 'M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13z',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 11v2',
  edit: 'M15 4l5 5 M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15z',
  check: 'M5 12l4 4L20 5',
  back: 'M15 6l-6 6 6 6',
  chart: 'M5 20V10h3v10 M11 20V4h3v16 M17 20v-7h3v7',
  close: 'M6 6l12 12 M6 18L18 6',
  settings: 'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  moon: 'M20.5 13A9 9 0 1 1 11 3a7 7 0 0 0 9.5 10z',
  system: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M10 18h4',
};

export function Icon({ name, color, size = 20 }: { name: IconName; color: string; size?: number }) {
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24">
    <path d={name in nutrientPaths ? nutrientPaths[name as keyof typeof nutrientPaths] : paths[name]} fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

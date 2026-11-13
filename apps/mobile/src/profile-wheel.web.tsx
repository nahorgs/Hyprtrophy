import { usePalette } from './ui';
import type { WheelProps } from './profile-wheel';
export function ProfileWheel({ label, value, options, onChange }: WheelProps) {
  const colors = usePalette();
  return <select aria-label={label} size={5} value={value} onChange={event => onChange(event.target.value)}
    style={{ flex: 1, minWidth: 0, height: 180, border: '1px solid ' + colors.edge, borderRadius: 4,
      background: colors.background, color: colors.text, fontFamily: 'DMSans', fontSize: 18, padding: 8, accentColor: colors.accent }}>
    {options.map(option => <option key={option} value={option}>{option}</option>)}
  </select>;
}

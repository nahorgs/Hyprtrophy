import { View } from 'react-native';
import { ProfileWheel } from './profile-wheel';
export type DateWheelProps = { value: string; onChange: (iso: string) => void };
export function ProfileDateWheel({ value, onChange }: DateWheelProps) {
  const [year, month, day] = value.split('-').map(Number);
  const now = new Date();
  const days = new Date(year, month, 0).getDate();
  function choose(y: number, m: number, d: number) {
    d = Math.min(d, new Date(y, m, 0).getDate());
    const next = [y, String(m).padStart(2, '0'), String(d).padStart(2, '0')].join('-');
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
    onChange(next > today ? today : next);
  }
  return <View style={{ flexDirection: 'row', gap: 8 }}>
    <ProfileWheel label="Day" value={String(day).padStart(2, '0')} options={Array.from({ length: days }, (_, i) => String(i + 1).padStart(2, '0'))} onChange={v => choose(year, month, Number(v))} />
    <ProfileWheel label="Month" value={String(month).padStart(2, '0')} options={Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))} onChange={v => choose(year, Number(v), day)} />
    <ProfileWheel label="Year" value={String(year)} options={Array.from({ length: now.getFullYear() - 1899 }, (_, i) => String(now.getFullYear() - i))} onChange={v => choose(Number(v), month, day)} />
  </View>;
}

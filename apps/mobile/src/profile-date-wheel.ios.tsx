import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, environment } from '@expo/ui/swift-ui/modifiers';
import { useTheme } from './theme';
import { usePalette } from './ui';
import type { DateWheelProps } from './profile-date-wheel';
export function ProfileDateWheel({ value, onChange }: DateWheelProps) {
  const { scheme } = useTheme();
  const colors = usePalette();
  return <Host style={{ height: 216, width: '100%' }} colorScheme={scheme} seedColor={colors.accent}>
    <DatePicker title="Birth date" selection={new Date(value + 'T12:00:00')} displayedComponents={['date']}
      range={{ start: new Date(1900, 0, 1), end: new Date() }}
      modifiers={[datePickerStyle('wheel'), environment('locale', 'en_GB')]}
      onDateChange={date => onChange([date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-'))} />
  </Host>;
}

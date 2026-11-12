import { Host, Picker, Text } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { useTheme } from './theme';
import { usePalette } from './ui';
import type { WheelProps } from './profile-wheel';
export function ProfileWheel({ label, value, options, onChange }: WheelProps) {
  const { scheme } = useTheme();
  const colors = usePalette();
  return <Host style={{ height: 180, flex: 1 }} colorScheme={scheme} seedColor={colors.accent}>
    <Picker label={label} selection={value} onSelectionChange={onChange} modifiers={[pickerStyle('wheel')]}>
      {options.map(option => <Text key={option} modifiers={[tag(option)]}>{option}</Text>)}
    </Picker>
  </Host>;
}

import { ScrollView, Pressable, Text } from 'react-native';
import { usePalette } from './ui';
export type WheelProps = { label: string; value: string; options: string[]; onChange: (value: string) => void };
export function ProfileWheel({ label, value, options, onChange }: WheelProps) {
  const colors = usePalette();
  return <ScrollView style={{ height: 180, flex: 1 }} accessibilityLabel={label}>
    {options.map(option => <Pressable key={option} accessibilityRole="button" accessibilityLabel={label + ', ' + option}
      accessibilityState={{ selected: value === option }} onPress={() => onChange(option)}
      style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: value === option ? colors.soft : colors.card }}>
      <Text style={{ fontFamily: 'DMSans', color: colors.text, fontSize: 20 }}>{option}</Text>
    </Pressable>)}
  </ScrollView>;
}

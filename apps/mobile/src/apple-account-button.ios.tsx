import { useTheme } from './theme';

export function AppleAccountButton({ onPress }: { onPress: () => void }) {
  const { scheme } = useTheme();
  const { AppleAuthenticationButton, AppleAuthenticationButtonStyle, AppleAuthenticationButtonType } =
    require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  return <AppleAuthenticationButton buttonType={AppleAuthenticationButtonType.CONTINUE}
    buttonStyle={scheme === 'dark' ? AppleAuthenticationButtonStyle.WHITE : AppleAuthenticationButtonStyle.BLACK}
    cornerRadius={8} style={{ width: '100%', height: 50 }} onPress={onPress} />;
}

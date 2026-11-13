import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { webSafeAreaPadding, type SafeEdge } from './safe-area-model';

export function SafeAreaView({ children, style, edges = ['top', 'right', 'bottom', 'left'] }: {
  children?: ReactNode; style?: StyleProp<ViewStyle>; edges?: readonly SafeEdge[];
}) {
  const flat = StyleSheet.flatten(style) ?? {};
  const padding = webSafeAreaPadding(flat as Record<string, unknown>, edges) as ViewStyle;
  return <View style={[style, padding]}>{children}</View>;
}

import { Modal as NativeModal, type ModalProps, View } from 'react-native';

export function AppModal({ label, children, ...props }: ModalProps & { label: string }) {
  return <NativeModal {...props} accessibilityLabel={label}>
    <View style={{ flex: 1 }} accessibilityViewIsModal role="dialog" accessibilityLabel={label}>{children}</View>
  </NativeModal>;
}

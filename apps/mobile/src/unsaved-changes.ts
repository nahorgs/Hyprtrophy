import { useFocusEffect, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';

export function useUnsavedChanges(dirty: boolean, discard: () => void) {
  const router = useRouter();
  const prompting = useRef(false);
  const confirm = useCallback((leave: () => void) => {
    if (prompting.current) return;
    prompting.current = true;
    const close = () => { prompting.current = false; };
    const proceed = () => { close(); discard(); leave(); };
    const message = 'Your unsaved changes will be discarded. Saved records are kept.';
    if (Platform.OS === 'web') {
      if (window.confirm('Leave without saving?\n\n' + message)) proceed(); else close();
    } else Alert.alert('Leave without saving?', message, [
      { text: 'Keep editing', style: 'cancel', onPress: close },
      { text: 'Leave', style: 'destructive', onPress: proceed },
    ], { cancelable: true, onDismiss: close });
  }, [discard]);
  usePreventRemove(dirty, ({ repeat }) => confirm(repeat));
  useFocusEffect(useCallback(() => {
    if (!dirty) return;
    if (Platform.OS === 'web') {
      const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
      window.addEventListener('beforeunload', prevent);
      return () => window.removeEventListener('beforeunload', prevent);
    }
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      confirm(() => BackHandler.exitApp()); return true;
    });
    return () => listener.remove();
  }, [dirty, confirm, router]));
}

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAccount } from '../src/account-provider';
import { AppleAccountButton } from '../src/apple-account-button';
import { Button, Card, Copy, Heading, Page, Title, usePalette } from '../src/ui';

const emailEnabled = process.env.EXPO_PUBLIC_ENABLE_EMAIL_SIGN_IN === 'true' && Platform.OS === 'ios';
const appleEnabled = process.env.EXPO_PUBLIC_ENABLE_APPLE_SIGN_IN === 'true' && Platform.OS === 'ios';

export default function Account() {
  const router = useRouter();
  const colors = usePalette();
  const { state, signIn, createEmailAccount, signInWithEmail, requestPasswordReset, completePasswordReset, deleteAccount, signOut, retry } = useAccount();
  const [mode, setMode] = useState<'sign-in' | 'create' | 'recover'>('sign-in');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [eraseLocal, setEraseLocal] = useState(false);
  useEffect(() => {
    if (state.phase === 'signed-out' && state.message?.startsWith('Password changed.')) {
      setMode('sign-in'); setCode('');
    }
    if (state.phase === 'signed-out') { setDeleteOpen(false); setDeletePassword(''); setEraseLocal(false); }
  }, [state.phase, state.message]);
  const busy = ['checking', 'signing-in', 'signing-out', 'sending-reset', 'resetting-password', 'deleting-account'].includes(state.phase);
  function back() { if (router.canGoBack()) router.back(); else router.replace('/'); }
  function submit() {
    const secret = password;
    setPassword('');
    if (mode === 'recover') {
      if (state.phase === 'reset-email-sent') void completePasswordReset(email, code, secret);
      else void requestPasswordReset(email);
    } else if (mode === 'create') { setMode('sign-in'); void createEmailAccount(email, secret); }
    else void signInWithEmail(email, secret);
  }
  const inputStyle = [styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.edge }];
  return <Page>
    <View style={{ alignSelf: 'flex-start' }}><Button label="Back" quiet icon="back" onPress={back} /></View>
    <Title title="Your account" subtitle="Keep your training close." />
    <Card>
      {state.phase === 'signed-in' ? <>
        <Heading>{state.provider === 'apple' ? 'Signed in with Apple' : 'Signed in with email'}</Heading>
        {state.user?.email ? <Copy>{state.user.email}</Copy> : <Copy>Your account is connected.</Copy>}
        <Button label="Sign out on this device" onPress={() => { void signOut(); }} />
        {deleteOpen ? <View style={styles.form}>
          <Heading>Delete account</Heading>
          <Copy>This permanently removes your sign-in and cloud account profile. {state.provider === 'apple'
            ? 'You’ll confirm with Apple before deletion. '
            : ''}Choose what happens to workouts, goals and your profile on this device.</Copy>
          <Button label="Keep data on this device" selected={!eraseLocal} onPress={() => setEraseLocal(false)} />
          <Button label="Erase data on this device" selected={eraseLocal} onPress={() => setEraseLocal(true)} />
          <Copy>{eraseLocal
            ? 'This also erases workouts, routines, manual readings, goals, profile and preferences here. Files you exported remain separate.'
            : 'Your workouts, readings, goals and profile will stay on this device.'}</Copy>
          {state.provider === 'email' ? <>
            <Text style={[styles.label, { color: colors.text }]}>Current password</Text>
            <TextInput accessibilityLabel="Current password to delete account" value={deletePassword} onChangeText={setDeletePassword}
              secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
              maxLength={128} style={inputStyle} placeholder="Current password" placeholderTextColor={colors.muted} />
          </> : null}
          <Button label={state.provider === 'apple' ? 'Continue with Apple to delete' : 'Permanently delete account'} onPress={() => Alert.alert('Delete your account?',
            eraseLocal ? 'Your cloud account and data saved in this app on this device will be removed. Exported files stay separate.'
              : 'Your cloud account will be removed. Your device data will stay here.', [
              { text: 'Cancel', style: 'cancel' },
              { text: state.provider === 'apple' ? 'Continue with Apple' : 'Delete account', style: 'destructive', onPress: () => {
                const secret = deletePassword; setDeletePassword(''); void deleteAccount(secret, eraseLocal);
              } },
            ])} />
          <Button label="Keep account" quiet onPress={() => { setDeleteOpen(false); setDeletePassword(''); }} />
        </View> : <Button label="Delete account" quiet onPress={() => setDeleteOpen(true)} />}
      </> : state.phase === 'unavailable' ? <>
        <Heading>Keep training on this device</Heading>
        <Copy>{state.reason === 'platform'
          ? 'Account sign-in needs a compatible iPhone build. Local workouts remain available.'
          : 'Accounts are not enabled in this build yet. Your local workouts remain available.'}</Copy>
        {emailEnabled && state.reason === 'platform' ? <Button label="Clear saved sign-in on this device" quiet onPress={() => { void signOut(); }} /> : null}
      </> : busy ? <>
        <ActivityIndicator color={colors.accent} accessibilityLabel="Account operation in progress" />
        <Copy status>{state.phase === 'deleting-account' ? 'Deleting your account…' : state.phase === 'sending-reset' ? 'Sending a reset code…' : state.phase === 'resetting-password' ? 'Changing your password…' : state.phase === 'signing-in' ? 'Connecting your account…' : state.phase === 'signing-out' ? 'Signing out…' : 'Checking your sign-in…'}</Copy>
      </> : state.phase === 'signed-out' || state.phase === 'check-email' || state.phase === 'reset-email-sent' ? <>
        <Heading>{mode === 'recover' ? 'Reset your password' : state.phase === 'check-email' ? 'Confirm your email' : mode === 'create' ? 'Create an account' : 'Sign in'}</Heading>
        {state.phase === 'check-email' ? <Copy>Open the confirmation link in your inbox. Then sign in here with the same email and password.</Copy> : null}
        {mode === 'recover' ? <Copy>We’ll send a code to your email. Your workouts on this device stay available.</Copy> : null}
        {emailEnabled ? <View style={styles.form}>
          <Text style={[styles.label, { color: colors.text }]}>Email</Text>
          <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none"
            autoCorrect={false} autoComplete="email" textContentType="emailAddress" keyboardType="email-address"
            maxLength={320} style={inputStyle} placeholder="you@example.com" placeholderTextColor={colors.muted} />
          {mode === 'recover' && state.phase === 'reset-email-sent' ? <>
            <Text style={[styles.label, { color: colors.text }]}>Six-digit code</Text>
            <TextInput accessibilityLabel="Six-digit reset code" value={code} onChangeText={setCode} keyboardType="number-pad"
              autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} style={inputStyle}
              placeholder="Code from your email" placeholderTextColor={colors.muted} />
          </> : null}
          {mode !== 'recover' || state.phase === 'reset-email-sent' ? <>
            <Text style={[styles.label, { color: colors.text }]}>{mode === 'recover' ? 'New password' : 'Password'}</Text>
            <TextInput accessibilityLabel={mode === 'recover' ? 'New password' : 'Password'} value={password} onChangeText={setPassword} secureTextEntry
              autoCapitalize="none" autoCorrect={false} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              textContentType={mode === 'sign-in' ? 'password' : 'newPassword'} maxLength={128} style={inputStyle}
              placeholder="At least 8 characters" placeholderTextColor={colors.muted} />
          </> : null}
          <Button label={mode === 'recover' ? state.phase === 'reset-email-sent' ? 'Change password' : 'Send reset code' : mode === 'create' ? 'Create account' : 'Sign in with email'} onPress={submit} />
          {mode === 'recover' && state.phase === 'reset-email-sent' ? <Button label="Send a new code" quiet onPress={() => { setCode(''); void requestPasswordReset(email); }} /> : null}
          <Button label={mode === 'create' ? 'Already have an account? Sign in' : mode === 'recover' ? 'Back to sign in' : 'New here? Create an account'} quiet
            onPress={() => { setMode(mode === 'sign-in' ? 'create' : 'sign-in'); setPassword(''); setCode(''); }} />
          {mode === 'sign-in' ? <Button label="Forgot password?" quiet onPress={() => { setMode('recover'); setPassword(''); }} /> : null}
        </View> : null}
        {appleEnabled ? <View style={styles.apple}>
          {emailEnabled ? <Copy>Or continue with Apple</Copy> : <Copy>Create an account or return with your Apple Account.</Copy>}
          <AppleAccountButton onPress={() => { void signIn(); }} />
        </View> : null}
      </> : <>
        <Heading>Check your sign-in</Heading>
        <Button label="Retry sign-in check" onPress={() => { void retry(); }} />
        <Button label="Sign out on this device" quiet onPress={() => { void signOut(); }} />
      </>}
      {state.message ? <Copy alert={state.error} status={!state.error}>{state.message}</Copy> : null}
    </Card>
    <Copy>Workouts and your local profile stay on this device. They are not uploaded or linked to this account. Cloud backup and sync are not connected.</Copy>
    <Copy>Signing out clears the saved sign-in on this device. Your local workouts, goals and profile remain available.</Copy>
    <Button label="Continue to my workouts" quiet onPress={() => router.replace('/history')} />
  </Page>;
}

const styles = StyleSheet.create({
  form: { gap: 10, marginTop: 14 },
  label: { fontFamily: 'DMSansSemiBold', fontSize: 15, marginTop: 7 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontFamily: 'DMSans', fontSize: 16 },
  apple: { gap: 12, marginTop: 20 },
});

import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAccount } from '../src/account-provider';
import { AppleAccountButton } from '../src/apple-account-button';
import { Button, Card, Copy, Heading, Page, Title, usePalette } from '../src/ui';

export default function Account() {
  const router = useRouter();
  const colors = usePalette();
  const { state, signIn, signOut, retry } = useAccount();
  const busy = ['checking', 'signing-in', 'signing-out'].includes(state.phase);
  function back() { if (router.canGoBack()) router.back(); else router.replace('/'); }
  return <Page>
    <View style={{ alignSelf: 'flex-start' }}><Button label="Back" quiet icon="back" onPress={back} /></View>
    <Title title="Your account" subtitle="Sign in with your Apple Account." />
    <Card>
      {state.phase === 'signed-in' ? <>
        <Heading>Signed in with Apple</Heading>
        {state.user?.email ? <Copy>{state.user.email}</Copy> : <Copy>Your Apple Account is connected.</Copy>}
        <Button label="Sign out on this device" onPress={() => { void signOut(); }} />
      </> : state.phase === 'unavailable' ? <>
        <Heading>Keep training on this device</Heading>
        <Copy>{state.reason === 'platform'
          ? 'Apple sign-in requires a compatible iPhone build. This browser preview and Android don’t sign in to Apple yet; local workouts remain available.'
          : 'Apple sign-in isn’t enabled in this development build yet. You can keep using the app without an account.'}</Copy>
      </> : busy ? <>
        <ActivityIndicator color={colors.accent} accessibilityLabel="Account operation in progress" />
        <Copy status>{state.phase === 'signing-in' ? 'Completing Apple sign-in…' : state.phase === 'signing-out' ? 'Signing out…' : 'Checking your sign-in…'}</Copy>
      </> : state.phase === 'signed-out' ? <>
        <Heading>Create an account or sign in</Heading>
        <Copy>Continue with Apple to create an account the first time, or return to your existing account. You can choose to hide your email.</Copy>
        <AppleAccountButton onPress={() => { void signIn(); }} />
      </> : <>
        <Heading>Check your sign-in</Heading>
        <Button label="Retry sign-in check" onPress={() => { void retry(); }} />
        <Button label="Sign out on this device" quiet onPress={() => { void signOut(); }} />
      </>}
      {state.message ? <Copy alert={state.error} status={!state.error}>{state.message}</Copy> : null}
    </Card>
    <Copy>Workouts and your local profile stay on this device. They aren’t uploaded or linked to this account. Cloud backup and sync aren’t connected.</Copy>
    <Copy>Signing out clears the saved sign-in on this device. Your local workouts, goals and profile remain available.</Copy>
    <Button label="Continue to my workouts" quiet onPress={() => router.replace('/history')} />
  </Page>;
}

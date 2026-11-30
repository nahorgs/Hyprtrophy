import 'react-native-url-polyfill/auto';
import { useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon, type IconName } from '../src/icon';
import { useJournalDay } from '../src/journal';
import type { AppearancePreference } from '../src/appearance-model';
import { useTheme } from '../src/theme';
import { Button, Card, Copy, Heading, Page, Title, useLocalData, usePalette } from '../src/ui';
import { deleteAllWorkouts, exportWorkouts, importWorkouts, readWeightUnit, saveWeightUnit } from '../src/workouts';
import { shareWorkoutExport } from '../src/workout-sharing';
import type { WeightUnit } from '../src/workout-model';
import { useRouter } from 'expo-router';
import { readDistanceUnit, saveDistanceUnit } from '../src/preferences';
import type { DistanceUnit } from '../src/distance-model';
import { useAccount } from '../src/account-provider';
import { eraseDeviceData } from '../src/device-data';

const options: { key: AppearancePreference; title: string; description: string; icon: IconName }[] = [
  { key: 'system', title: 'System', description: 'Match your device’s appearance', icon: 'system' },
  { key: 'light', title: 'Light', description: 'White surfaces and maroon accents', icon: 'sun' },
  { key: 'dark', title: 'Dark', description: 'Dark surfaces and softer accents', icon: 'moon' },
];

function publicPageUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:' && parsed.hostname && !parsed.username && !parsed.password &&
        !parsed.port && !parsed.hash && !parsed.search && host.includes('.') && !host.startsWith('[') &&
        !/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) &&
        !/(?:^|\.)(?:localhost|local|internal|example|test|invalid)$/.test(host) &&
        !/(?:^|\.)example\.(?:com|net|org)$/.test(host)) return parsed.toString();
  } catch { /* Unconfigured or invalid public page. */ }
  return undefined;
}

const privacyUrl = publicPageUrl(process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL);
const supportUrl = publicPageUrl(process.env.EXPO_PUBLIC_SUPPORT_URL);

function AppearanceOption({ option, selected, onPress }: {
  option: typeof options[number]; selected: boolean; onPress: () => void;
}) {
  const colors = usePalette();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={option.title + ' appearance'}
    accessibilityHint={option.description} accessibilityState={{ selected }} onPress={onPress}
    {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
    style={({ pressed }) => [styles.option, {
      backgroundColor: selected || hovered || pressed ? colors.soft : colors.card,
      borderColor: selected ? colors.accent : colors.line,
    }, focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
    <View style={[styles.optionIcon, { backgroundColor: selected ? colors.card : colors.background }]}>
      <Icon name={option.icon} color={selected ? colors.accent : colors.muted} size={23} />
    </View>
    <View style={styles.labels}>
      <Text style={[styles.label, { color: colors.text }]}>{option.title}</Text>
      <Text style={[styles.description, { color: colors.muted }]}>{option.description}</Text>
    </View>
    <View style={[styles.selector, { borderColor: selected ? colors.accent : colors.edge, backgroundColor: selected ? colors.accent : 'transparent' }]}>
      {selected && <Icon name="check" color={colors.card} size={15} />}
    </View>
  </Pressable>;
}

export default function Settings() {
  const router = useRouter();
  const { state: account } = useAccount();
  const { day } = useJournalDay();
  const { preference, scheme, error, setPreference } = useTheme();
  const colors = usePalette();
  const [saved, setSaved] = useState(false);
  const { data: unit, failed: unitFailed, refresh: refreshUnit } = useLocalData(readWeightUnit);
  const { data: distanceUnit, failed: distanceFailed, refresh: refreshDistance } = useLocalData(readDistanceUnit);
  const [distanceStatus, setDistanceStatus] = useState('');
  const [distanceError, setDistanceError] = useState('');
  const [dataStatus, setDataStatus] = useState('');
  const [dataError, setDataError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmEraseDevice, setConfirmEraseDevice] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState('');
  const [deviceError, setDeviceError] = useState('');
  const [publicPageError, setPublicPageError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const [importingNow, setImportingNow] = useState(false);
  const exportPending = useRef(false);
  function changeUnit(next: WeightUnit) {
    try { saveWeightUnit(next); refreshUnit(); setDataError(''); setDataStatus('Weight unit saved. Existing weights are unchanged.'); }
    catch { setDataError('Couldn’t save the weight unit. Try again.'); }
  }
  function changeDistanceUnit(next: DistanceUnit) {
    try {
      saveDistanceUnit(next); refreshDistance(); setDistanceError('');
      setDistanceStatus('Distance unit saved. Distances now display in ' + (next === 'mi' ? 'miles.' : 'kilometers.'));
    } catch { setDistanceStatus(''); setDistanceError('Couldn’t save the distance unit. Your previous choice is kept. Try again.'); }
  }
  async function exportData() {
    if (exportPending.current) return;
    exportPending.current = true;
    setExporting(true); setDataError(''); setDataStatus('');
    try {
      await shareWorkoutExport(JSON.stringify(exportWorkouts(), null, 2));
      setDataStatus(Platform.OS === 'web' ? 'Download requested. Check your browser’s downloads.' : 'Export sheet closed. Any copy you saved is separate from this app.');
    } catch { setDataError('Couldn’t export workouts or clean up the temporary file. Your workouts are unchanged. Try again.'); }
    finally { exportPending.current = false; setExporting(false); }
  }
  function importData() {
    if (importingNow) return;
    setImportingNow(true); setDataError(''); setDataStatus('');
    try {
      const result = importWorkouts(JSON.parse(importText));
      setImportText(''); setImporting(false);
      setDataStatus(`Imported ${result.sessions} workout${result.sessions === 1 ? '' : 's'} and ${result.routines} routine${result.routines === 1 ? '' : 's'}. Existing records were kept.`);
    } catch (error) {
      setDataError(error instanceof SyntaxError ? 'Paste the complete JSON export, then try again.' :
        error instanceof Error ? error.message : 'Couldn’t import workouts. Your existing records are unchanged.');
    } finally { setImportingNow(false); }
  }
  function eraseWorkouts() {
    try {
      deleteAllWorkouts(); setConfirmDelete(false); setDataError('');
      setDataStatus('All saved workouts and the active draft were deleted. Manual activity, routines, macros, goals, your profile and preferences remain on this device.');
    } catch { setDataError('Couldn’t delete workouts. Try again.'); }
  }
  function eraseDevice() {
    try {
      eraseDeviceData();
      setConfirmEraseDevice(false); setDeviceError('');
      setDeviceStatus('Training data, readings and profile were erased from this device. Your account and exported files are separate. Appearance resets when you reopen the app.');
      refreshUnit(); refreshDistance();
    } catch {
      setDeviceStatus(''); setDeviceError('Some device data could remain. Retry this action after checking that storage is available.');
    }
  }
  async function openPublicPage(url: string) {
    setPublicPageError('');
    try { await Linking.openURL(url); }
    catch { setPublicPageError('Couldn’t open the page. Check your connection and try again.'); }
  }
  return <Page tab="settings" day={day}>
    <Title title="Settings" />
    {account.phase !== 'unavailable' && <Button label={account.phase === 'signed-in' ? 'Account · Signed in' : 'Account · Create or sign in'} onPress={() => router.navigate('/account')} />}
    <Button label="Your profile" icon="system" onPress={() => router.navigate('/profile')} />
    <Card>
      <View style={styles.cardHeading}><Icon name="sun" color={colors.accent} size={22} /><Heading>Appearance</Heading></View>
      <Copy>Choose how HypertrophyIQ looks on this device.</Copy>
      <View style={styles.options}>
        {options.map(option => <AppearanceOption key={option.key} option={option} selected={preference === option.key}
          onPress={() => setSaved(setPreference(option.key))} />)}
      </View>
      <Copy status>{saved ? 'Appearance saved. ' : ''}{preference === 'system'
        ? `Following your device · ${scheme === 'dark' ? 'Dark' : 'Light'} mode`
        : `${preference === 'dark' ? 'Dark' : 'Light'} mode is on.`}</Copy>
      {error ? <Copy alert>{error}</Copy> : null}
    </Card>
    <Card>
      <Heading>Workout units</Heading>
      <Copy>Choose how weights are entered and displayed. Saved loads keep their original precision.</Copy>
      <View style={styles.unitActions}>
        {(['lb', 'kg'] as const).map(value => <Button key={value} label={value === 'lb' ? 'Pounds (lb)' : 'Kilograms (kg)'}
          selected={unit === value} onPress={() => changeUnit(value)} />)}
      </View>
      {unitFailed ? <><Copy alert>Your saved weight unit couldn’t load.</Copy><Button label="Retry weight unit" onPress={refreshUnit} /></> : null}
    </Card>
    <Card>
      <Heading>Distance units</Heading>
      <Copy>Show distance traveled alongside steps in miles or kilometers. Changing units keeps the original distance unchanged.</Copy>
      <View style={styles.unitActions}>
        {(['mi', 'km'] as const).map(value => <Button key={value} label={value === 'mi' ? 'Miles (mi)' : 'Kilometers (km)'}
          selected={!distanceFailed && distanceUnit === value} disabled={distanceUnit === undefined && !distanceFailed}
          onPress={() => changeDistanceUnit(value)} />)}
      </View>
      {distanceFailed ? <><Copy alert>Your saved distance unit couldn’t load. Choose a unit to replace it, or retry.</Copy><Button label="Retry distance unit" onPress={refreshDistance} /></> :
        distanceUnit === undefined ? <Copy>Opening distance preference…</Copy> : null}
      {distanceStatus ? <Copy status>{distanceStatus}</Copy> : null}
      {distanceError ? <Copy alert>{distanceError}</Copy> : null}
    </Card>
    <Card>
      <Heading>Your workout data</Heading>
      <Copy>Workouts are saved on this device. Export includes your routines, active draft and completed sessions as versioned JSON. Manual activity, macros, goals and your profile are not included.</Copy>
      <Copy>Export is a separate copy, not automatic backup. Reinstalling the app or losing this device may lose local history. Import merges a saved export and never overwrites a conflicting record.</Copy>
      <View style={styles.unitActions}>
        <Button label={exporting ? 'Opening export…' : 'Export workouts'} disabled={exporting || importing || confirmDelete} onPress={() => { void exportData(); }} />
        <Button label={importing ? 'Close import' : 'Import workouts'} disabled={exporting || confirmDelete} onPress={() => { setImporting(value => !value); setDataStatus(''); setDataError(''); }} />
      </View>
      {importing ? <View style={[styles.importBox, { borderTopColor: colors.line }]}>
        <Heading>Paste a workout export</Heading>
        <Copy>Paste the complete JSON downloaded from HypertrophyIQ. Import is additive and safe to retry; a conflicting ID stops the whole import.</Copy>
        <TextInput value={importText} onChangeText={setImportText} multiline textAlignVertical="top" autoCapitalize="none" autoCorrect={false}
          accessibilityLabel="Workout export JSON" placeholder="Paste JSON here" placeholderTextColor={colors.muted}
          style={[styles.importInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.line }]} />
        <View style={styles.unitActions}>
          <Button label="Cancel import" quiet onPress={() => { setImportText(''); setImporting(false); }} />
          <Button label={importingNow ? 'Importing…' : 'Import JSON'} disabled={importingNow || !importText.trim()} onPress={importData} />
        </View>
      </View> : null}
      {confirmDelete ? <>
        <Heading>Delete all workouts?</Heading>
        <Copy>This permanently removes completed workouts and the active draft from this device. It cannot be undone here. Routines, macros, goals, preferences and files you exported are kept. Remove routines individually in Workouts → Routines.</Copy>
        <View style={styles.unitActions}>
          <Button label="Cancel deletion" onPress={() => setConfirmDelete(false)} />
          <Button label="Permanently delete workouts" disabled={exporting} onPress={eraseWorkouts} />
        </View>
      </> : <Button label="Delete all workouts" disabled={exporting} onPress={() => { setConfirmDelete(true); setDataStatus(''); setDataError(''); }} />}
      {dataStatus ? <Copy status>{dataStatus}</Copy> : null}
      {dataError ? <Copy alert>{dataError}</Copy> : null}
    </Card>
    <Card>
      <Heading>Privacy and connections</Heading>
      <Copy>Account access is managed separately from your local profile. Health and nutrition services are not connected; daily readings appear only when you enter them. Workout exports contain personal training records; choose where you save or share them.</Copy>
      {privacyUrl ? <Button label="Privacy policy" onPress={() => { void openPublicPage(privacyUrl); }} /> : null}
      {supportUrl ? <Button label="Support" onPress={() => { void openPublicPage(supportUrl); }} /> : null}
      {publicPageError ? <Copy alert>{publicPageError}</Copy> : null}
    </Card>
    <Card>
      <Heading>Data on this device</Heading>
      <Copy>Erase workouts, routines, manual readings, goals, profile and preferences saved in this app. This does not delete your cloud account, sign you out, or remove files you exported.</Copy>
      {confirmEraseDevice ? <>
        <Copy alert>This cannot be undone in the app. If any storage step fails, retry here; records that were already erased cannot be restored.</Copy>
        <View style={styles.unitActions}>
          <Button label="Keep device data" onPress={() => setConfirmEraseDevice(false)} />
          <Button label="Permanently erase device data" onPress={eraseDevice} />
        </View>
      </> : <Button label="Erase data on this device" quiet onPress={() => { setConfirmEraseDevice(true); setDeviceStatus(''); setDeviceError(''); }} />}
      {deviceStatus ? <Copy status>{deviceStatus}</Copy> : null}
      {deviceError ? <Copy alert>{deviceError}</Copy> : null}
    </Card>
  </Page>;
}

const styles = StyleSheet.create({
  unitActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardHeading: { alignItems: 'center', gap: 10 },
  options: { gap: 10 },
  option: { minHeight: 80, padding: 13, gap: 12, flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1 },
  optionIcon: { width: 42, height: 42, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  labels: { flex: 1, minWidth: 0, gap: 4 },
  label: { fontSize: 16, fontFamily: 'DMSansSemiBold' },
  description: { fontSize: 13, lineHeight: 19 },
  selector: { width: 23, height: 23, flexShrink: 0, borderWidth: 1.5, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  importBox: { gap: 10, marginTop: 12, paddingTop: 14, borderTopWidth: 1 },
  importInput: { minHeight: 150, maxHeight: 260, borderWidth: 1, borderRadius: 12, padding: 12, fontFamily: 'DMSans', fontSize: 14, lineHeight: 20 },
});

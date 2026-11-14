import { useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, View, type TextInputInstance, type ViewInstance } from 'react-native';
import { useJournalDay } from '../src/journal';
import { readProfile, saveProfile } from '../src/profile';
import { experienceLevels, trainingGoals, validateProfile, ProfileValidationFailure, type UserProfile } from '../src/profile-model';
import { useUnsavedChanges } from '../src/unsaved-changes';
import { Button, Copy, Field, Heading, Page, Title, useLocalData } from '../src/ui';
import { BirthDateField, MeasurementField } from '../src/profile-measurements';

export default function Profile() {
  const { day } = useJournalDay();
  const { data, failed, refresh } = useLocalData(readProfile);
  return <Page tab="settings" day={day}>
    <Title title="Your profile" subtitle="A few details to make this space yours." />
    {failed ? <><Copy alert>Your profile could not load. Saved data has been kept.</Copy><Button label="Retry" onPress={refresh} /></> :
      data ? <ProfileForm initial={data} /> : <Copy>Opening your profile…</Copy>}
  </Page>;
}

function ProfileForm({ initial }: { initial: UserProfile }) {
  const [draft, setDraft] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [invalid, setInvalid] = useState<keyof UserProfile>();
  const nameInput = useRef<TextInputInstance>(null);
  const daysInput = useRef<TextInputInstance>(null);
  const errors = useRef<ViewInstance>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useUnsavedChanges(JSON.stringify(draft) !== JSON.stringify(baseline), () => setDraft(baseline));
  function change(key: keyof UserProfile, value: string) {
    setDraft(current => ({ ...current, [key]: value })); setError(''); setInvalid(undefined); setSaved(false);
  }
  function save() {
    let validated: UserProfile;
    try { validated = validateProfile(draft); }
    catch (failure) {
      setSaved(false);
      const field = failure instanceof ProfileValidationFailure ? failure.field : undefined;
      setInvalid(field); setError(failure instanceof Error ? failure.message : 'Check your profile fields.');
      if (field === 'name') nameInput.current?.focus();
      else if (field === 'daysPerWeek') daysInput.current?.focus();
      else requestAnimationFrame(() => {
        if (Platform.OS === 'web') errors.current?.focus();
        else { const tag = findNodeHandle(errors.current); if (tag) AccessibilityInfo.setAccessibilityFocus(tag); }
      });
      return;
    }
    try { saveProfile(validated); setDraft(validated); setBaseline(validated); setError(''); setInvalid(undefined); setSaved(true); }
    catch { setSaved(false); setError('Could not save your profile. Your entries are ready to retry.'); }
  }
  return <>
    <Copy>Add a name to personalize this space. Other details are optional; add only what you want stored on this device.</Copy>
    <Field label="Name" inputRef={nameInput} value={draft.name} errorText={invalid === 'name' ? error : undefined} maxLength={60} autoComplete="name" onChangeText={v => change('name', v)} />
    <View style={styles.section}>
      <Heading>Personal details</Heading>
      <BirthDateField value={draft.birthDate} onChange={v => change('birthDate', v)} />
      <View style={styles.row}>
        <View style={styles.cell}><MeasurementField kind="height" value={draft.heightCm} unit={draft.heightUnit} onChange={v => change('heightCm', v)} onUnitChange={v => change('heightUnit', v)} /></View>
        <View style={styles.cell}><MeasurementField kind="weight" value={draft.weightKg} unit={draft.bodyWeightUnit} onChange={v => change('weightKg', v)} onUnitChange={v => change('bodyWeightUnit', v)} /></View>
      </View>
      <Copy>Measurements are optional context. This does not change workout loads or nutrition targets.</Copy>
    </View>
    <View style={styles.section}>
      <Heading>Training focus</Heading>
      <Copy>Your Goal</Copy><View style={styles.choices}>{trainingGoals.map(goal => <Button key={goal} label={goal} selected={draft.goal === goal} onPress={() => change('goal', draft.goal === goal ? '' : goal)} />)}</View>
      <Copy>Experience</Copy><View style={styles.choices}>{experienceLevels.map(level => <Button key={level} label={level} selected={draft.experience === level} onPress={() => change('experience', draft.experience === level ? '' : level)} />)}</View>
      <Field label="Training days per week (1–7)" inputRef={daysInput} value={draft.daysPerWeek} errorText={invalid === 'daysPerWeek' ? error : undefined} maxLength={1} keyboardType="number-pad" onChangeText={v => change('daysPerWeek', v)} />
      <Field label="Available equipment" errorText={invalid === 'equipment' ? error : undefined} placeholder="For example, dumbbells and a bench" value={draft.equipment} maxLength={300} onChangeText={v => change('equipment', v)} />
      <Field label="Training preferences or limitations (optional)" errorText={invalid === 'considerations' ? error : undefined} value={draft.considerations} maxLength={500} onChangeText={v => change('considerations', v)} />
    </View>
    <Copy>This is a local profile, not an online account. No profile data is uploaded. Browser storage is not encrypted; avoid sensitive medical details. These preferences do not generate a training or medical recommendation.</Copy>
    {error ? <View ref={errors} accessible accessibilityLabel={error} tabIndex={-1}><Copy alert>{error}</Copy></View> : null}
    {saved ? <Copy status>Profile saved on this device.</Copy> : null}
    <Button label="Save profile" icon="check" primary onPress={save} />
  </>;
}
const styles = StyleSheet.create({ section: { gap: 10, paddingTop: 8 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, cell: { flex: 1, minWidth: 120 }, choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } });

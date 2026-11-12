import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useJournalDay } from '../src/journal';
import { readProfile, saveProfile } from '../src/profile';
import { experienceLevels, trainingGoals, validateProfile, type UserProfile } from '../src/profile-model';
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
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  function change(key: keyof UserProfile, value: string) {
    setDraft(current => ({ ...current, [key]: value })); setError(''); setSaved(false);
  }
  function save() {
    let validated: UserProfile;
    try { validated = validateProfile(draft); }
    catch (failure) { setSaved(false); setError(failure instanceof Error ? failure.message : 'Check your profile fields.'); return; }
    try { saveProfile(validated); setError(''); setSaved(true); }
    catch { setSaved(false); setError('Could not save your profile. Your entries are ready to retry.'); }
  }
  return <>
    <Copy>Rohan is the starter profile. Other details are optional; add only what you want stored on this device.</Copy>
    <Field label="Name" value={draft.name} maxLength={60} autoComplete="given-name" onChangeText={v => change('name', v)} />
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
      <Copy>Your goal</Copy><View style={styles.choices}>{trainingGoals.map(goal => <Button key={goal} label={goal} selected={draft.goal === goal} onPress={() => change('goal', draft.goal === goal ? '' : goal)} />)}</View>
      <Copy>Experience</Copy><View style={styles.choices}>{experienceLevels.map(level => <Button key={level} label={level} selected={draft.experience === level} onPress={() => change('experience', draft.experience === level ? '' : level)} />)}</View>
      <Field label="Training days per week (1–7)" value={draft.daysPerWeek} maxLength={1} keyboardType="number-pad" onChangeText={v => change('daysPerWeek', v)} />
      <Field label="Available equipment" placeholder="For example, dumbbells and a bench" value={draft.equipment} maxLength={300} onChangeText={v => change('equipment', v)} />
      <Field label="Training preferences or limitations (optional)" value={draft.considerations} maxLength={500} onChangeText={v => change('considerations', v)} />
    </View>
    <Copy>This is a local profile, not an online account. No profile data is uploaded. Browser storage is not encrypted; avoid sensitive medical details. These preferences do not generate a training or medical recommendation.</Copy>
    {error ? <Copy alert>{error}</Copy> : null}
    {saved ? <Copy status>Profile saved on this device.</Copy> : null}
    <Button label="Save profile" icon="check" primary onPress={save} />
  </>;
}
const styles = StyleSheet.create({ section: { gap: 10, paddingTop: 8 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, cell: { flex: 1, minWidth: 120 }, choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } });

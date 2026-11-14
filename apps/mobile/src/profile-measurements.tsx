import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppModal as Modal } from './app-modal';
import { SafeAreaView } from './safe-area';
import { Button, Copy, Heading, usePalette } from './ui';
import { useReducedMotion } from './motion';
import { ProfileWheel } from './profile-wheel';
import { ProfileDateWheel } from './profile-date-wheel';
import { canonicalMeasurement, displayBirthDate, displayMeasurement, measurementParts } from './profile-model';

function PickerSheet({ title, children, onCancel, onClear, onDone, error }: {
  title: string; children: ReactNode; onCancel: () => void; onClear: () => void; onDone: () => void; error?: string;
}) {
  const colors = usePalette();
  const reduced = useReducedMotion();
  return <Modal label={title} visible transparent animationType={reduced ? 'none' : 'slide'} onRequestClose={onCancel}>
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000088' }}>
      <SafeAreaView edges={['bottom']} style={{ maxHeight: '90%', backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.edge, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }} accessibilityViewIsModal>
          <View style={{ alignItems: 'center', gap: 8 }}><Heading>{title}</Heading><Button label="Cancel" quiet onPress={onCancel} /></View>
          {children}
          {error ? <Copy alert>{error}</Copy> : null}
          <View style={styles.between}><Button label="Clear" quiet onPress={onClear} /><Button label="Done" primary onPress={onDone} /></View>
        </ScrollView>
      </SafeAreaView>
    </View>
  </Modal>;
}

export function BirthDateField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const colors = usePalette();
  return <View style={styles.field}>
    <Text style={[styles.label, { color: colors.text }]}>Birth Date (DD-MM-YYYY)</Text>
    <Button icon="calendar" label={displayBirthDate(value)} accessibilityLabel={'Birth date, ' + (value ? displayBirthDate(value) : 'not set')}
      onPress={() => { const now = new Date(); setDraft(value || [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')); setOpen(true); }} />
    {open && <PickerSheet title="Birth date" onCancel={() => setOpen(false)} onClear={() => { onChange(''); setOpen(false); }} onDone={() => { onChange(draft); setOpen(false); }}>
      <Copy>{displayBirthDate(draft)}</Copy><ProfileDateWheel value={draft} onChange={setDraft} />
    </PickerSheet>}
  </View>;
}

export function MeasurementField({ kind, value, unit, onChange, onUnitChange }: {
  kind: 'height' | 'weight'; value: string; unit: 'cm' | 'ft-in' | 'kg' | 'lb'; onChange: (value: string) => void; onUnitChange: (unit: string) => void;
}) {
  const colors = usePalette();
  const [open, setOpen] = useState(false);
  const [whole, setWhole] = useState('0');
  const [part, setPart] = useState('0');
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState('');
  const imperialHeight = unit === 'ft-in';
  const max = imperialHeight ? 9 : unit === 'cm' ? 300 : unit === 'kg' ? 600 : 1322;
  function show() {
    const parts = measurementParts(value, unit);
    setWhole(parts.whole); setPart(parts.part);
    setChanged(false); setError(''); setOpen(true);
  }
  function done() {
    if (!changed) { setOpen(false); return; }
    const amount = imperialHeight ? Number(whole) * 12 + Number(part) : Number(whole) + Number(part) / 10;
    const canonical = canonicalMeasurement(amount, unit);
    if (Number(canonical) <= 0 || Number(canonical) > (kind === 'height' ? 300 : 600)) { setError('Choose a ' + kind + ' above zero and within the supported range.'); return; }
    onChange(canonical); setOpen(false);
  }
  return <View style={styles.field}>
    <Text style={[styles.label, { color: colors.text }]}>{kind === 'height' ? 'Height' : 'Body Weight'}</Text>
    <View style={styles.units}>{(kind === 'height' ? ['cm', 'ft-in'] : ['kg', 'lb']).map(option =>
      <Button key={option} label={option === 'ft-in' ? 'ft / in' : option} selected={unit === option} quiet onPress={() => onUnitChange(option)} />)}</View>
    <Button label={displayMeasurement(value, unit)} accessibilityLabel={(kind === 'height' ? 'Height' : 'Body weight') + ', ' + displayMeasurement(value, unit)} onPress={show} />
    {open && <PickerSheet title={kind === 'height' ? 'Height' : 'Body weight'} error={error} onCancel={() => setOpen(false)} onClear={() => { onChange(''); setOpen(false); }} onDone={done}>
      <Copy>{imperialHeight ? 'Feet and inches' : unit + ' and tenths'}</Copy>
      <View style={styles.wheels}>
        <ProfileWheel label={imperialHeight ? 'Feet' : unit} value={whole} options={Array.from({ length: max + 1 }, (_, i) => String(i))} onChange={v => { setWhole(v); setChanged(true); setError(''); }} />
        <ProfileWheel label={imperialHeight ? 'Inches' : 'Tenths'} value={part} options={Array.from({ length: imperialHeight ? 12 : 10 }, (_, i) => String(i))} onChange={v => { setPart(v); setChanged(true); setError(''); }} />
      </View>
    </PickerSheet>}
  </View>;
}
const styles = StyleSheet.create({ field: { gap: 4 }, label: { fontFamily: 'DMSansSemiBold', fontSize: 14 }, between: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, units: { flexDirection: 'row' }, wheels: { flexDirection: 'row', gap: 12 } });

import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { DailyGoals, MacroTotals } from './health-model';
import { caloriesFromMacros } from './health-model';
import { Icon, type IconName } from './icon';
import { Button, Card, Copy, Field, Heading, IconBadge, usePalette, type Tone } from './ui';
import { useReducedMotion } from './motion';
import { GoalProgress } from './goal-progress';
import { DistancePreferenceError, useDistanceReading } from './distance';

export type ImportedDailyMetrics = {
  activity?: {
    steps?: number; distanceMeters?: number; activeCalories?: number; workoutMinutes?: number; source?: string;
    stepsByInterval?: number[]; caloriesByInterval?: number[];
    sessions?: { name: string; minutes: number }[];
  };
  nutrition?: MacroTotals & { source?: string };
};

export const sampleImports: ImportedDailyMetrics = {
  activity: {
    steps: 6842, distanceMeters: 4930, activeCalories: 318, workoutMinutes: 65, source: 'Apple Health sample',
    stepsByInterval: [90, 20, 30, 240, 725, 880, 640, 810, 1040, 920, 952, 495],
    caloriesByInterval: [4, 1, 2, 12, 27, 35, 20, 28, 54, 48, 59, 28],
    sessions: [{ name: 'Outdoor walk', minutes: 28 }, { name: 'Strength training', minutes: 37 }],
  },
  nutrition: { proteinGrams: 118, carbGrams: 172, fatGrams: 54, source: 'MyFitnessPal sample' },
};
export const sampleGoals: DailyGoals = {
  steps: 8000, activeCalories: 500, workoutMinutes: 90, proteinGrams: 140, carbGrams: 210, fatGrams: 65,
};

export function SourceDetails({ source }: { source?: string }) {
  const [open, setOpen] = useState(false);
  const colors = usePalette();
  return <View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      style={({ pressed }) => ({ minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: pressed ? colors.soft : 'transparent' })}>
      <Icon name="system" color={colors.accent} size={15} /><Text style={{ fontFamily: 'Manrope', fontSize: 12, color: colors.accent }}>About these readings</Text>
      <Icon name={open ? 'close' : 'next'} color={colors.accent} size={12} />
    </Pressable>
    {open && <Copy>{source ?? 'No readings for this date.'}{source?.includes('sample') ? ' — Illustrative preview data. No live connection is active; targets may also be examples.' : ''}</Copy>}
  </View>;
}

type ReadingProps = {
  label: string;
  value?: number;
  goal?: number;
  unit: 'steps' | 'kcal' | 'min' | 'g';
  tone: Tone;
  semanticColor?: string;
  icon: IconName;
  featured?: boolean;
  expanded?: boolean;
  onPress?: () => void;
  detail?: string;
  spokenDetail?: string;
};

const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const spokenUnits = { steps: 'steps', kcal: 'kilocalories', min: 'minutes', g: 'grams' };
const macroFields = [
  { key: 'proteinGrams', label: 'Protein (g)' },
  { key: 'carbGrams', label: 'Carbs (g)' },
  { key: 'fatGrams', label: 'Fat (g)' },
] as const;
const goalFields = [
  { key: 'steps', label: 'Steps' },
  { key: 'activeCalories', label: 'Active calories (kcal)' },
  { key: 'workoutMinutes', label: 'Training time (min)' },
  ...macroFields,
] as const;

function hasValue(value?: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function Reading({ label, value, goal, unit, tone, icon, featured, expanded, onPress, semanticColor, detail, spokenDetail }: ReadingProps) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const amount = hasValue(value) ? number.format(value) : null;
  const target = hasValue(goal) && goal > 0 ? goal : null;
  const percentage = hasValue(value) && target ? value / target * 100 : null;
  const text = colors.text;
  const muted = colors.muted;
  const accessible = [
    label, amount === null ? 'No data' : amount + ' ' + spokenUnits[unit],
    percentage !== null ? Math.floor(percentage) + '% of goal' : null,
    target !== null ? 'Goal ' + number.format(target) + ' ' + spokenUnits[unit] : 'No daily goal set',
    spokenDetail,
  ].filter(Boolean).join(', ');
  const content = <>
    <View style={styles.readingHeader}>
      <View style={styles.metricHeading}><Icon name={icon} size={20} color={semanticColor ?? colors[tone]} />
        {onPress && <Text style={[styles.label, { color: muted }]}>{label}</Text>}
      </View>
      {onPress ? expanded ? <Text style={[styles.disclosure, { color: muted }]}>−</Text> :
        <Icon name="next" color={muted} size={16} /> : null}
    </View>
    {!onPress && <Text style={[styles.label, { color: muted }]}>{label}</Text>}
    <View style={styles.readingValue}>
      <View style={styles.valueLine}>
        <Text style={[onPress ? styles.largeValue : styles.value, featured && styles.featuredValue, { color: text }]}>{amount ?? '—'}</Text>
        {amount !== null ? <Text style={[styles.unit, { color: muted }]}>{unit}</Text> : null}
      </View>
      {detail ? <Text style={[styles.hint, { color: muted }]}>{detail}</Text> : null}
    </View>
    <View style={styles.progress}>
      <GoalProgress value={value} goal={target ?? undefined} color={semanticColor ?? colors[tone]} />
      <Text style={[styles.hint, { color: muted }]}>
        {target === null ? 'No daily goal set' : (percentage === null ? 'Goal ' : Math.floor(percentage) + '% of ') + number.format(target) + ' ' + unit}
      </Text>
    </View>
  </>;
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={accessible} accessibilityState={{ expanded }} aria-expanded={expanded}
      onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.reading, styles.tile, {
        backgroundColor: hovered || pressed || expanded ? colors.soft : colors.card,
        borderColor: expanded ? (semanticColor ?? colors[tone]) : colors.line,
      }, focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
      {content}
    </Pressable>
  ) : <View accessible accessibilityLabel={accessible} style={styles.reading}>{content}</View>;
}

function MetricsEditor({ kind, values, onSave, onCancel }: {
  kind: 'goals' | 'macros';
  values: DailyGoals;
  onSave: (values: DailyGoals) => void;
  onCancel: () => void;
}) {
  const fields = kind === 'goals' ? goalFields : macroFields;
  const [draft, setDraft] = useState(() => Object.fromEntries(fields.map(({ key }) => [key, String(values[key] ?? '')])));
  const [error, setError] = useState('');
  const title = kind === 'goals' ? 'Daily goals' : 'Enter macros';
  const colors = usePalette();
  const reduced = useReducedMotion();
  function save() {
    const next: DailyGoals = {};
    for (const { key, label } of fields) {
      const input = draft[key].trim().replace(',', '.');
      if (!input) continue;
      const amount = Number(input);
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(input) || !Number.isFinite(amount) ||
          (kind === 'goals' && amount <= 0) || (key === 'steps' && !Number.isSafeInteger(amount))) {
        setError(label + (kind === 'goals' ? ' needs a positive target.' : ' needs a nonnegative number.'));
        return;
      }
      next[key] = amount;
    }
    try {
      onSave(next);
    } catch {
      setError('Couldn’t save your changes. Your entries are ready to retry.');
    }
  }
  return (
    <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onCancel}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.editorOverlay}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.editorScroll}>
    <View accessibilityViewIsModal style={[styles.editor, { backgroundColor: colors.card }]}>
      <View style={styles.sectionHeader}><IconBadge name={kind === 'goals' ? 'target' : 'nutrition'} tone={kind === 'goals' ? 'orange' : 'teal'} />
      <Heading>{title}</Heading>
      </View>
      <Copy>{kind === 'goals' ? 'These targets apply across dates. Leave a target blank to clear it.' : 'Leave a field blank if you didn’t track it.'}</Copy>
      <View style={styles.inputs}>
        {fields.map(({ key, label }) => (
          <View key={key} style={styles.inputCell}>
            <Field label={label} value={draft[key]} keyboardType={key === 'steps' ? 'number-pad' : 'decimal-pad'}
              onChangeText={text => { setDraft(current => ({ ...current, [key]: text })); setError(''); }} />
          </View>
        ))}
      </View>
      {error ? <Copy alert>{error}</Copy> : null}
      <View style={styles.actions}>
        <View style={styles.grow}><Button label={kind === 'goals' ? 'Save goals' : 'Save macros'} icon="check" primary onPress={save} /></View>
        <Button label="Cancel" quiet onPress={onCancel} />
      </View>
    </View></ScrollView></KeyboardAvoidingView></Modal>
  );
}

function ActivityBreakdown({ values, unit }: { values: number[]; unit: 'steps' | 'kcal' }) {
  const colors = usePalette();
  const [details, setDetails] = useState(false);
  const peak = Math.max(1, ...values);
  const hour = new Intl.DateTimeFormat(undefined, { hour: 'numeric' });
  return <>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={styles.bars}>
      {values.map((value, index) => <View key={index} style={[styles.bar, {
        backgroundColor: unit === 'steps' ? colors.movement : colors.energy,
        height: `${value / peak * 100}%`,
      }]} />)}
    </View>
    <View style={styles.axis}><Copy>Midnight</Copy><Copy>Noon</Copy><Copy>Midnight</Copy></View>
    <Button label={details ? 'Hide interval values' : 'View interval values'} quiet onPress={() => setDetails(!details)} />
    {details && values.map((value, index) => {
      const from = hour.format(new Date(2000, 0, 1, index * 2));
      const to = hour.format(new Date(2000, 0, 1, index * 2 + 2));
      return <View key={index} style={styles.axis}><Copy>{from}–{to}</Copy><Copy>{number.format(value)} {unit}</Copy></View>;
    })}
  </>;
}

export type ActivityDetail = 'steps' | 'calories' | 'time';
export type ActivitySection = ActivityDetail | 'goals';

export function ActivityPanel({ activity, goals, exampleGoals, onSaveGoals, initialDetail }: {
  activity?: ImportedDailyMetrics['activity']; goals?: DailyGoals; exampleGoals?: boolean;
  onSaveGoals: (goals: DailyGoals) => void; initialDetail?: ActivitySection;
}) {
  const colors = usePalette();
  const distance = useDistanceReading(activity?.distanceMeters);
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 320 || fontScale > 1.4;
  const [expanded, setExpanded] = useState<ActivitySection | undefined>(initialDetail);
  const [message, setMessage] = useState('');
  const intervals = expanded === 'steps' ? activity?.stepsByInterval : activity?.caloriesByInterval;

  function toggle(panel: NonNullable<typeof expanded>) {
    setExpanded(current => current === panel ? undefined : panel);
    setMessage('');
  }

  return (
    <>
      <View style={styles.sectionHeader}>
          <View style={styles.grow}><Heading>Daily activity</Heading>
        </View>
        <Button label={expanded === 'goals' ? 'Close goals' : 'Edit goals'} quiet onPress={() => toggle('goals')} />
      </View>
      <View style={[styles.row, stacked && styles.stacked]}>
        <Reading label="Steps" value={activity?.steps} goal={goals?.steps} unit="steps" tone="teal" icon="steps" semanticColor={colors.movement}
          detail={distance.text} spokenDetail={distance.spoken}
          expanded={expanded === 'steps'} onPress={() => toggle('steps')} />
        <Reading label="Active calories" value={activity?.activeCalories} goal={goals?.activeCalories} unit="kcal" tone="orange" icon="flame" semanticColor={colors.energy}
          expanded={expanded === 'calories'} onPress={() => toggle('calories')} />
      </View>
      <DistancePreferenceError failed={distance.failed} refresh={distance.refresh} />
      {(expanded === 'steps' || expanded === 'calories') && (
        <Card>
          <Heading>{expanded === 'steps' ? 'Step count' : 'Active calories burned'}</Heading>
          {expanded === 'steps' ? <><Copy>{distance.text}</Copy><Copy>Walking and running distance. Choose miles or kilometers in Settings.</Copy></> : null}
          <Copy>{activity?.source ? 'Source: ' + activity.source : 'Readings from a connected health app will appear here.'}</Copy>
          {intervals && <ActivityBreakdown key={expanded} values={intervals} unit={expanded === 'steps' ? 'steps' : 'kcal'} />}
        </Card>
      )}
      {expanded === 'goals' && (
        <MetricsEditor kind="goals" values={goals ?? {}} onCancel={() => setExpanded(undefined)}
          onSave={values => { onSaveGoals(values); setExpanded(undefined); setMessage('Daily goals saved.'); }} />
      )}
      <View style={styles.row}>
        <Reading label="Training time" value={activity?.workoutMinutes} goal={goals?.workoutMinutes} unit="min"
          tone="blue" icon="clock" semanticColor={colors.training} expanded={expanded === 'time'} onPress={() => toggle('time')} />
      </View>
      {expanded === 'time' && <Card>
        <Heading>Imported sessions</Heading>
        {activity?.sessions?.length ? <>
          {activity.sessions.map((session, index) => <View key={index} style={styles.axis}>
            <Copy>{session.name}</Copy><Copy>{session.minutes} min</Copy>
          </View>)}
          {activity.source && <Copy>{activity.source}</Copy>}
        </> : <Copy>{activity?.source ?? 'Workout summaries from your health app will appear here.'}</Copy>}
      </Card>}
      {message ? <Copy status>{message}</Copy> : null}
      <SourceDetails source={activity?.source} />
    </>
  );
}

export function NutritionPanel({ nutrition, goals, onSaveMacros, onOpen, initialEditing = false, onCloseEditor }: {
  nutrition?: ImportedDailyMetrics['nutrition']; goals?: DailyGoals;
  onSaveMacros?: (values: MacroTotals) => void; onOpen?: () => void;
  initialEditing?: boolean; onCloseEditor?: () => void;
}) {
  const [editing, setEditing] = useState(initialEditing);
  const colors = usePalette();
  useEffect(() => setEditing(initialEditing), [initialEditing]);
  const [saved, setSaved] = useState(false);
  const [selectedMacro, setSelectedMacro] = useState<keyof MacroTotals>('proteinGrams');
  const macroColors = [colors.protein, colors.carbohydrate, colors.fat];
  const totalCalories = caloriesFromMacros(nutrition);
  const { width, fontScale } = useWindowDimensions();
  const stackMacros = width < 300 || fontScale > 1.4;
  const selectedValue = nutrition?.[selectedMacro];
  const selectedGoal = goals?.[selectedMacro];
  const selectedName = macroFields.find(field => field.key === selectedMacro)?.label.replace(' (g)', '');
  return (
    <>
      <View style={styles.nutrition}>
        <View style={styles.sectionHeader}>
          <View style={styles.grow}><Heading prominent>Daily macros</Heading></View>
          {onOpen ? <Button label="Details" quiet accessibilityLabel="View nutrition" onPress={onOpen} /> :
            onSaveMacros ? <Button label="Edit" icon="edit" accessibilityLabel="Edit macros" quiet onPress={() => {
              setSaved(false);
              setEditing(!editing);
            }} /> : null}
        </View>
        <View accessible accessibilityLabel={'Total calories, ' + (totalCalories === undefined ? 'not available' : number.format(totalCalories) + ' kilocalories, calculated from macros')}
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Icon name="flame" color={colors.energy} size={20} /><Text style={{ fontFamily: 'ManropeSemiBold', fontSize: 14, color: colors.text }}>Total calories</Text></View>
          <Text style={{ fontFamily: 'ManropeSemiBold', fontSize: 25, color: colors.text, fontVariant: ['tabular-nums'] }}>{totalCalories === undefined ? '—' : number.format(totalCalories)}<Text style={{ fontFamily: 'Manrope', fontSize: 12 }}> kcal</Text></Text>
        </View>
        <Copy>{totalCalories === undefined ? 'Log all three macros to calculate calories.' : 'Calculated from macros · 4 / 4 / 9 kcal per gram'}</Copy>
        <View style={[styles.macroComposition, stackMacros && styles.stacked]}>
          {macroFields.map(({ key, label }, index) => {
            const value = nutrition?.[key];
            const goal = goals?.[key];
            const name = label.replace(' (g)', '');
            const total = hasValue(value) ? number.format(value) : '—';
            const target = hasValue(goal) && goal > 0 ? number.format(goal) : '—';
            return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: selectedMacro === key }} onPress={() => setSelectedMacro(key)} accessibilityLabel={name + ', ' + (hasValue(value) ? total + ' grams logged' : 'No data') + ', ' +
              (hasValue(goal) && goal > 0 ? 'target ' + target + ' grams' : 'No target set')}
              style={({ pressed }) => [styles.macroCell, { borderBottomColor: selectedMacro === key ? macroColors[index] : colors.line,
                backgroundColor: pressed ? colors.soft : 'transparent' }]}>
              <View style={styles.macroLabel}><Icon name={index === 0 ? 'protein' : index === 1 ? 'carbs' : 'fat'} size={18} color={macroColors[index]} />
                <Text style={[styles.macroName, { color: colors.muted }]}>{name}</Text></View>
              <Text style={[styles.macroTotal, { color: colors.text }]}>{total}<Text style={styles.macroUnit}> g</Text></Text>
              <GoalProgress value={value} goal={goal} color={macroColors[index]} />
              <Text style={[styles.macroTarget, { color: colors.muted }]}>{hasValue(goal) && goal > 0 ? target + ' g goal' : 'No target'}</Text>
            </Pressable>;
          })}
        </View>
        <Copy status>{selectedName}: {hasValue(selectedValue) && hasValue(selectedGoal) && selectedGoal > 0 ?
          selectedValue < selectedGoal ? number.format(selectedGoal - selectedValue) + ' g remaining' : selectedValue > selectedGoal ? number.format(selectedValue - selectedGoal) + ' g above target' : 'Target reached' : 'No reading or target for this date.'}</Copy>
        <SourceDetails source={nutrition?.source} />
      </View>
      {editing && onSaveMacros && (
        <MetricsEditor kind="macros" values={nutrition ?? {}} onCancel={() => { setEditing(false); onCloseEditor?.(); }}
          onSave={values => { onSaveMacros(values); setEditing(false); setSaved(true); onCloseEditor?.(); }} />
      )}
      {saved ? <Copy status>Macros saved for this date.</Copy> : null}
    </>
  );
}

const styles = StyleSheet.create({
  nutrition: { gap: 8 },
  macroComposition: { flexDirection: 'row', gap: 12 },
  macroCell: { flex: 1, minWidth: 0, paddingVertical: 10, gap: 10, borderBottomWidth: 1 },
  macroLabel: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  macroUnit: { fontFamily: 'Manrope', fontSize: 13 },
  compositionBar: { flexDirection: 'row', height: 5, gap: 3, overflow: 'hidden' },
  macroLedger: { borderTopWidth: 1, borderBottomWidth: 1 },
  macroColumns: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: 10, gap: 12 },
  macroRow: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: 14, gap: 12 },
  macroName: { minWidth: 0, fontSize: 12, fontFamily: 'ManropeSemiBold' },
  macroTotal: { minWidth: 0, fontSize: 28, fontFamily: 'ManropeSemiBold', fontVariant: ['tabular-nums'], letterSpacing: -0.6 },
  macroTarget: { minWidth: 0, fontSize: 11, fontFamily: 'Manrope', fontVariant: ['tabular-nums'] },
  columnLabel: { fontSize: 12, fontFamily: 'Manrope', letterSpacing: 0 },
  macroSource: { fontSize: 12, lineHeight: 18 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  grow: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', gap: 9 },
  stacked: { flexDirection: 'column' },
  reading: { flex: 1, minWidth: 0, gap: 8 },
  readingValue: { flexGrow: 1, gap: 4 },
  valueLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 },
  readingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 3 },
  metricHeading: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  tile: { borderBottomWidth: 1, paddingVertical: 10, minHeight: 136 },
  label: { fontSize: 13, fontFamily: 'ManropeBold', flexShrink: 1 },
  largeValue: { fontSize: 30, fontFamily: 'ManropeSemiBold', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  value: { fontSize: 23, fontFamily: 'ManropeBold', fontVariant: ['tabular-nums'], letterSpacing: -0.45 },
  featuredValue: { fontSize: 42, letterSpacing: -1.4 },
  unit: { fontSize: 12, fontFamily: 'ManropeSemiBold' },
  disclosure: { fontSize: 16, fontFamily: 'ManropeBold' },
  progress: { gap: 6, marginTop: 4 },
  track: { height: 6, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  hint: { fontSize: 12, lineHeight: 17 },
  bars: { height: 72, flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  inputs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputCell: { flexBasis: 115, flexGrow: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  editorOverlay: { flex: 1, backgroundColor: '#17142688' },
  editorScroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  editor: { width: '100%', maxWidth: 480, alignSelf: 'center', borderRadius: 26, padding: 20, gap: 18 },
});

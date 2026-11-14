import { createRef, useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type TextInputInstance } from 'react-native';
import { AppModal as Modal } from './app-modal';
import { GlassSheen, useGlass } from './glass';
import type { DailyGoals, MacroTotals, ManualActivity } from './health-model';
import { calorieGoalProgress, caloriesFromMacros } from './health-model';
import { Icon, type IconName } from './icon';
import { Button, Card, Copy, Field, Heading, IconBadge, usePalette, type Tone } from './ui';
import { useReducedMotion } from './motion';
import { GoalProgress } from './goal-progress';
import { DistancePreferenceError, useDistanceReading } from './distance';
import { metersPerMile, type DistanceUnit } from './distance-model';
import { labelCase } from './label-case';
import { Cascade } from './scroll-cascade';
import { GoalRing } from './metric-visuals';

export type ImportedDailyMetrics = {
  activity?: {
    steps?: number; distanceMeters?: number; activeCalories?: number; workoutMinutes?: number; source?: string;
    stepsByInterval?: number[]; caloriesByInterval?: number[];
    sessions?: { name: string; minutes: number }[];
  };
  nutrition?: MacroTotals & { source?: string };
};

export function SourceDetails({ source }: { source?: string }) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const colors = usePalette();
  return <View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => ({ minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 8,
        backgroundColor: pressed ? colors.soft : 'transparent',
        ...(focused ? { outlineWidth: 2, outlineStyle: 'solid' as const, outlineOffset: 2, outlineColor: colors.accent } : {}) })}>
      <Icon name="system" color={colors.accent} size={15} /><Text style={{ fontFamily: 'DMSans', fontSize: 12, color: colors.accent }}>About These Readings</Text>
      <Icon name={open ? 'close' : 'next'} color={colors.accent} size={12} />
    </Pressable>
    {open && <Copy>{source ?? 'No readings for this date. Add a manual entry to see your data here.'}</Copy>}
  </View>;
}

type ReadingProps = {
  label: string;
  value?: number;
  goal?: number;
  unit: 'steps' | 'kcal' | 'min' | 'g';
  tone: Tone;
  semanticColor?: string;
  surfaceColor?: string;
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
  { key: 'activeCalories', label: 'Energy Burned (kcal)' },
  { key: 'caloriesConsumed', label: 'Calorie Target (kcal)' },
  { key: 'workoutMinutes', label: 'Training time (min)' },
  ...macroFields,
] as const;

function hasValue(value?: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function Reading({ label, value, goal, unit, tone, icon, featured, expanded, onPress, semanticColor, surfaceColor, detail, spokenDetail }: ReadingProps) {
  const glass = useGlass();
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
        {onPress && <Text style={[styles.label, { color: muted }]}>{labelCase(label)}</Text>}
      </View>
      {onPress ? expanded ? <Text style={[styles.disclosure, { color: muted }]}>−</Text> :
        <Icon name="next" color={muted} size={16} /> : null}
    </View>
    {!onPress && <Text style={[styles.label, { color: muted }]}>{labelCase(label)}</Text>}
    <View style={styles.readingValue}>
      <View style={styles.valueLine}>
        <Text style={[onPress ? styles.largeValue : styles.value, featured && styles.featuredValue, { color: text }]}>{amount ?? '—'}</Text>
        {amount !== null ? <Text style={[styles.unit, { color: muted }]}>{unit}</Text> : null}
      </View>
      {detail ? <Text style={[styles.hint, { color: muted }]}>{detail}</Text> : null}
    </View>
    <View style={styles.progress}>
      <GoalRing value={value} goal={target ?? undefined} color={semanticColor ?? colors[tone]} size={64} />
      <Text style={[styles.hint, { color: muted }]}>
        {target === null ? 'No daily goal set' : (percentage === null ? 'Goal ' : Math.floor(percentage) + '% of ') + number.format(target) + ' ' + unit}
      </Text>
    </View>
  </>;
  return onPress ? (
    <Cascade style={styles.readingSlot}><Pressable accessibilityRole="button" accessibilityLabel={accessible} accessibilityState={{ expanded }} aria-expanded={expanded}
      onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.reading, styles.tile, {
        ...glass, backgroundColor: hovered || pressed ? colors.hover : glass.backgroundColor,
        borderColor: expanded || hovered || pressed ? (semanticColor ?? colors[tone]) : glass.borderColor,
      }, focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
      <GlassSheen />
      {content}
    </Pressable></Cascade>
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
  const invalidField = fields.find(({ label }) => error.startsWith(label + ' needs '))?.key;
  const inputs = useRef<Record<string, { current: TextInputInstance | null }>>({});
  fields.forEach(({ key }) => { inputs.current[key] ??= createRef<TextInputInstance>(); });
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
        inputs.current[key]?.current?.focus();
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
    <Modal label={title} visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onCancel}>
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
            <Field label={label} value={draft[key]} inputRef={inputs.current[key]} errorText={invalidField === key ? error : undefined} keyboardType={key === 'steps' ? 'number-pad' : 'decimal-pad'}
              onChangeText={text => { setDraft(current => ({ ...current, [key]: text })); setError(''); }} />
          </View>
        ))}
      </View>
      {error && !invalidField ? <Copy alert>{error}</Copy> : null}
      <View style={styles.actions}>
        <View style={styles.grow}><Button label={kind === 'goals' ? 'Save goals' : 'Save macros'} icon="check" primary onPress={save} /></View>
        <Button label="Cancel" quiet onPress={onCancel} />
      </View>
    </View></ScrollView></KeyboardAvoidingView></Modal>
  );
}

const activityFields = [
  { key: 'steps', label: 'Steps' },
  { key: 'distanceMeters', label: 'Distance' },
  { key: 'activeCalories', label: 'Energy Burned (kcal)' },
  { key: 'workoutMinutes', label: 'Training time (min)' },
] as const;

function ActivityEditor({ values, unit, onSave, onDelete, onCancel }: {
  values?: ManualActivity; unit: DistanceUnit;
  onSave: (values: ManualActivity) => void; onDelete: () => void; onCancel: () => void;
}) {
  const initialDistance = values?.distanceMeters === undefined ? '' : String(Number(
    (values.distanceMeters / (unit === 'mi' ? metersPerMile : 1000)).toFixed(3)));
  const [draft, setDraft] = useState(() => Object.fromEntries(activityFields.map(({ key }) => [key,
    values?.[key] === undefined ? '' : key === 'distanceMeters' ? initialDistance : String(values[key]),
  ])));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputs = useRef<Record<string, { current: TextInputInstance | null }>>({});
  activityFields.forEach(({ key }) => { inputs.current[key] ??= createRef<TextInputInstance>(); });
  const invalidField = activityFields.find(({ key, label }) => error.startsWith((key === 'distanceMeters' ? label + ' (' + unit + ')' : label) + ' needs '))?.key;
  const colors = usePalette();
  const reduced = useReducedMotion();
  function save() {
    const next: ManualActivity = {};
    for (const { key, label } of activityFields) {
      const input = draft[key].trim().replace(',', '.');
      if (!input) continue;
      const amount = Number(input);
      const name = key === 'distanceMeters' ? label + ' (' + unit + ')' : label;
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(input) || !Number.isFinite(amount) || amount > Number.MAX_SAFE_INTEGER ||
          (key === 'steps' && !Number.isSafeInteger(amount))) {
        setError(name + ' needs a nonnegative' + (key === 'steps' ? ' whole' : '') + ' number.');
        inputs.current[key]?.current?.focus();
        return;
      }
      const stored = key === 'distanceMeters' ? input === initialDistance && values?.distanceMeters !== undefined ?
        values.distanceMeters : amount * (unit === 'mi' ? metersPerMile : 1000) : amount;
      if (!Number.isFinite(stored) || stored > Number.MAX_SAFE_INTEGER) {
        setError(name + ' needs a smaller number.');
        inputs.current[key]?.current?.focus();
        return;
      }
      next[key] = stored;
    }
    if (Object.keys(next).length === 0) {
      setError('Enter at least one reading, or cancel.');
      inputs.current.steps?.current?.focus();
      return;
    }
    try { onSave(next); } catch { setError('Couldn’t save activity. Your entries are ready to retry.'); }
  }
  function remove() {
    try { onDelete(); } catch { setError('Couldn’t remove activity. Your saved entry is still here. Retry.'); }
  }
  return <Modal label="Manual activity" visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onCancel}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.editorOverlay}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.editorScroll}>
        <View accessibilityViewIsModal style={[styles.editor, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}><IconBadge name="steps" tone="teal" /><Heading>Manual activity</Heading></View>
           <Copy>Record readings for this date. Leave a field blank if you did not track it.</Copy>
          <View style={styles.inputs}>{activityFields.map(({ key, label }) => {
            const name = key === 'distanceMeters' ? label + ' (' + unit + ')' : label;
            return <View key={key} style={styles.inputCell}><Field label={name} value={draft[key]}
              inputRef={inputs.current[key]} errorText={invalidField === key ? error : undefined}
              keyboardType={key === 'steps' ? 'number-pad' : 'decimal-pad'}
              onChangeText={text => { setDraft(current => ({ ...current, [key]: text })); setError(''); }} /></View>;
          })}</View>
          {error && !invalidField ? <Copy alert>{error}</Copy> : null}
          <View style={styles.actions}><View style={styles.grow}><Button label="Save activity" icon="check" primary onPress={save} /></View>
            <Button label="Cancel" quiet onPress={onCancel} /></View>
          {values && (confirmDelete ? <View style={styles.actions}><Copy alert>Remove this date’s manual activity?</Copy>
            <Button label="Remove activity" onPress={remove} /><Button label="Keep entry" quiet onPress={() => setConfirmDelete(false)} /></View> :
            <Button label="Remove manual entry" quiet onPress={() => setConfirmDelete(true)} />)}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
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

export function ActivityPanel({ activity, manualActivity, goals, onSaveGoals, onSaveActivity, onDeleteActivity, initialDetail, goalsUnavailable = false }: {
  activity?: ImportedDailyMetrics['activity']; manualActivity?: ManualActivity; goals?: DailyGoals;
  onSaveGoals: (goals: DailyGoals) => void; onSaveActivity: (readings: ManualActivity) => void; onDeleteActivity: () => void; initialDetail?: ActivitySection;
  goalsUnavailable?: boolean;
}) {
  const colors = usePalette();
  const distance = useDistanceReading(activity?.distanceMeters);
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 350 || fontScale > 1.3;
  const [expanded, setExpanded] = useState<ActivitySection | undefined>(initialDetail);
  const [message, setMessage] = useState('');
  const [editingActivity, setEditingActivity] = useState(false);
  const intervals = expanded === 'steps' ? activity?.stepsByInterval : activity?.caloriesByInterval;

  function toggle(panel: NonNullable<typeof expanded>) {
    setExpanded(current => current === panel ? undefined : panel);
    setMessage('');
  }

  return (
    <View style={styles.activityPanel}>
      <View style={styles.utilityRow}>
        <Button label={manualActivity ? 'Edit activity' : 'Log activity'} disabled={goalsUnavailable || distance.failed || !distance.unit} quiet onPress={() => setEditingActivity(true)} />
        <Button label={expanded === 'goals' ? 'Close goals' : 'Edit goals'} disabled={goalsUnavailable} quiet onPress={() => toggle('goals')} />
      </View>
      {editingActivity && distance.unit && <ActivityEditor values={manualActivity} unit={distance.unit} onCancel={() => setEditingActivity(false)}
        onSave={values => { onSaveActivity(values); setEditingActivity(false); setMessage('Manual activity saved for this date.'); }}
        onDelete={() => { onDeleteActivity(); setEditingActivity(false); setMessage('Manual activity removed for this date.'); }} />}
      <View style={[styles.row, stacked && styles.stacked]}>
        <Reading label="Steps" value={activity?.steps} goal={goals?.steps} unit="steps" tone="teal" icon="steps" semanticColor={colors.movement} surfaceColor={colors.movementSoft}
          detail={distance.text} spokenDetail={distance.spoken}
          expanded={expanded === 'steps'} onPress={() => toggle('steps')} />
        <Reading label="Energy Burned" value={activity?.activeCalories} goal={goals?.activeCalories} unit="kcal" tone="orange" icon="flame" semanticColor={colors.energy} surfaceColor={colors.energySoft}
          expanded={expanded === 'calories'} onPress={() => toggle('calories')} />
      </View>
      <DistancePreferenceError failed={distance.failed} refresh={distance.refresh} />
      {(expanded === 'steps' || expanded === 'calories') && (
        <Card>
          <Heading>{expanded === 'steps' ? 'Step Count' : 'Energy Burned'}</Heading>
          {expanded === 'steps' ? <><Copy>{distance.text}</Copy><Copy>Walking and running distance. Choose miles or kilometers in Settings.</Copy></> : null}
          <Copy>{activity?.source ? 'Source: ' + activity.source : 'No readings for this date. Use Log activity to enter them.'}</Copy>
          {intervals && <ActivityBreakdown key={expanded} values={intervals} unit={expanded === 'steps' ? 'steps' : 'kcal'} />}
        </Card>
      )}
      {expanded === 'goals' && !goalsUnavailable && (
        <MetricsEditor kind="goals" values={goals ?? {}} onCancel={() => setExpanded(undefined)}
          onSave={values => { onSaveGoals(values); setExpanded(undefined); setMessage('Daily goals saved.'); }} />
      )}
      <View style={styles.row}>
        <Reading label="Training time" value={activity?.workoutMinutes} goal={goals?.workoutMinutes} unit="min"
          tone="blue" icon="clock" semanticColor={colors.training} surfaceColor={colors.trainingSoft} expanded={expanded === 'time'} onPress={() => toggle('time')} />
      </View>
      {expanded === 'time' && <Card>
        <Heading>{activity?.source === 'Manual entry' ? 'Training time' : 'Imported sessions'}</Heading>
        {activity?.sessions?.length ? <>
          {activity.sessions.map((session, index) => <View key={index} style={styles.axis}>
            <Copy>{session.name}</Copy><Copy>{session.minutes} min</Copy>
          </View>)}
          {activity.source && <Copy>{activity.source}</Copy>}
        </> : <Copy>{activity?.source ?? 'No training time recorded for this date.'}</Copy>}
      </Card>}
      {message ? <Copy status>{message}</Copy> : null}
      <SourceDetails source={activity?.source} />
    </View>
  );
}

function CalorieSummary({ children, onOpen, label }: { children: ReactNode; onOpen?: () => void; label: string }) {
  const colors = usePalette();
  const glass = useGlass();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  if (!onOpen) return <View style={[styles.calorieSummary, glass]}>{children}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label + '. View nutrition.'} onPress={onOpen}
    onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.calorieSummary, glass,
      (hovered || pressed) && { backgroundColor: colors.hover, borderColor: colors.accent },
      focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 3 }]}>{children}</Pressable>;
}

export function NutritionPanel({ nutrition, goals, onSaveMacros, onOpen, onOpenGoals, initialEditing = false, onCloseEditor }: {
  nutrition?: ImportedDailyMetrics['nutrition']; goals?: DailyGoals;
  onSaveMacros?: (values: MacroTotals) => void; onOpen?: () => void;
  initialEditing?: boolean; onCloseEditor?: () => void;
  onOpenGoals?: () => void;
}) {
  const [editing, setEditing] = useState(initialEditing);
  const glass = useGlass();
  const colors = usePalette();
  useEffect(() => setEditing(initialEditing), [initialEditing]);
  const [saved, setSaved] = useState(false);
  const [selectedMacro, setSelectedMacro] = useState<keyof MacroTotals>('proteinGrams');
  const [focusedMacro, setFocusedMacro] = useState<keyof MacroTotals>();
  const macroColors = [colors.protein, colors.carbohydrate, colors.fat];
  const totalCalories = caloriesFromMacros(nutrition);
  const calorieProgress = calorieGoalProgress(totalCalories, goals?.caloriesConsumed);
  const { width, fontScale } = useWindowDimensions();
  const stackMacros = width < 350 || fontScale > 1.3;
  const showCalorieRing = fontScale <= 1.3;
  const calorieLabel = 'Calories Consumed, ' + (totalCalories === undefined ? 'not available' : number.format(totalCalories) + ' kilocalories, calculated from macros') +
    (calorieProgress.goal ? ', goal ' + number.format(calorieProgress.goal) + ' kilocalories' : ', no calorie goal set');
  const selectedValue = nutrition?.[selectedMacro];
  const selectedGoal = goals?.[selectedMacro];
  const selectedName = macroFields.find(field => field.key === selectedMacro)?.label.replace(' (g)', '');
  return (
    <>
      <View style={styles.nutrition}>
        <View style={[styles.calorieHeading, { borderColor: colors.line }]}><Icon name="energy" color={colors.energy} size={22} />
          <Text accessibilityRole="header" {...(Platform.OS === 'web' ? { 'aria-level': 2 } : {})} style={[styles.calorieTitle, { color: colors.text }]}>Calories Consumed</Text></View>
        <Cascade><CalorieSummary onOpen={onOpen} label={calorieLabel}>
          <GlassSheen />
          <View style={styles.calorieValueLine}>
            <View accessible={!onOpen} accessibilityLabel={onOpen ? undefined : calorieLabel}
              style={styles.calorieNumber}>
              <Text style={[styles.calorieValue, { color: colors.text }]}>{totalCalories === undefined ? '—' : number.format(totalCalories)}</Text>
              <Text style={[styles.calorieUnit, { color: colors.muted }]}>kcal</Text>
            </View>
            {showCalorieRing && <GoalRing value={totalCalories} goal={calorieProgress.goal} color={colors.accent} size={68} />}
            {onOpen ? <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Icon name="next" color={colors.accent} size={22} /></View> :
            onSaveMacros ? <Button label="Details" icon="edit" accessibilityLabel="Details, edit macros" quiet onPress={() => {
              setSaved(false); setEditing(!editing);
            }} /> : null}
          </View>
          {!showCalorieRing && <GoalProgress value={totalCalories} goal={calorieProgress.goal} color={colors.accent} />}
          <View style={styles.calorieTargetRow}>
            <View style={styles.grow}><Copy>{calorieProgress.goal ? number.format(calorieProgress.goal) + ' kcal Goal' +
              (calorieProgress.percentage === undefined ? '' : ' · ' + calorieProgress.percentage + '%') : 'No Calorie Goal Set'}</Copy></View>
            {onOpenGoals && <Button label={calorieProgress.goal ? 'Edit Target' : 'Set Target'} quiet onPress={onOpenGoals} />}
          </View>
          {calorieProgress.remaining !== undefined ? <Copy>{number.format(Math.abs(calorieProgress.remaining)) +
            (calorieProgress.remaining >= 0 ? ' kcal remaining' : ' kcal above your target')}</Copy> : null}
        </CalorieSummary></Cascade>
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
              onFocus={() => setFocusedMacro(key)} onBlur={() => setFocusedMacro(undefined)}
              style={({ pressed }) => [styles.macroCell, glass, { borderBottomColor: selectedMacro === key ? macroColors[index] : glass.borderColor,
                backgroundColor: pressed ? colors.hover : glass.backgroundColor },
                focusedMacro === key && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
              <View style={styles.macroLabel}><Icon name={index === 0 ? 'protein' : index === 1 ? 'carbs' : 'fat'} size={18} color={macroColors[index]} />
                <Text style={[styles.macroName, { color: colors.muted }]}>{name}</Text></View>
              <Text style={[styles.macroTotal, { color: colors.text }]}>{total}<Text style={styles.macroUnit}> g</Text></Text>
              <GoalRing value={value} goal={goal} color={macroColors[index]} size={60} />
              <Text style={[styles.macroTarget, { color: colors.muted }]}>{hasValue(goal) && goal > 0 ? target + ' g goal' : 'No target'}</Text>
            </Pressable>;
          })}
        </View>
        <Copy status>{selectedName}: {hasValue(selectedValue) && hasValue(selectedGoal) && selectedGoal > 0 ?
          selectedValue < selectedGoal ? number.format(selectedGoal - selectedValue) + ' g remaining' : selectedValue > selectedGoal ? number.format(selectedValue - selectedGoal) + ' g above target' : 'Target reached' : 'No reading or target for this date.'}</Copy>
        <View style={styles.sourceFooter}><SourceDetails source={nutrition?.source} /></View>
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
  activityPanel: { gap: 16, minWidth: 0, paddingBottom: 4 },
  readingSlot: { flex: 1, minWidth: 0, minHeight: 156 },
  nutrition: { flexGrow: 1, gap: 16 },
  sourceFooter: { marginTop: 'auto' },
  calorieSummary: { gap: 10, padding: 20, borderRadius: 24, borderCurve: 'continuous' },
  calorieHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingTop: 4, paddingBottom: 2 },
  calorieTitle: { fontFamily: 'DMSansBold', fontSize: 23, lineHeight: 30, flexShrink: 1, textAlign: 'center', letterSpacing: -0.5 },
  calorieValueLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 0 },
  calorieNumber: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 7, flexShrink: 1 },
  calorieTargetRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  calorieValue: { fontFamily: 'DMSansSemiBold', fontSize: 44, lineHeight: 56, letterSpacing: -0.8, fontVariant: ['tabular-nums'], flexShrink: 1 },
  calorieUnit: { fontFamily: 'DMSans', fontSize: 14 },
  utilityRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end' },
  macroComposition: { flexDirection: 'row', gap: 8 },
  macroCell: { flex: 1, minWidth: 0, padding: 12, gap: 10, alignItems: 'center', borderBottomWidth: 2, borderRadius: 16, borderCurve: 'continuous' },
  macroLabel: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  macroUnit: { fontFamily: 'DMSans', fontSize: 13 },
  macroName: { minWidth: 0, fontSize: 12, fontFamily: 'DMSansSemiBold' },
  macroTotal: { minWidth: 0, fontSize: 28, fontFamily: 'DMSansSemiBold', fontVariant: ['tabular-nums'], letterSpacing: -0.6 },
  macroTarget: { minWidth: 0, fontSize: 11, fontFamily: 'DMSans', fontVariant: ['tabular-nums'] },
  sectionHeader: { alignItems: 'center', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', gap: 16 },
  stacked: { flexDirection: 'column' },
  reading: { flex: 1, minWidth: 0, gap: 8 },
  readingValue: { flexGrow: 1, gap: 4 },
  valueLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 },
  readingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 3 },
  metricHeading: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  tile: { borderWidth: 1, borderRadius: 24, borderCurve: 'continuous', padding: 20, minHeight: 164 },
  label: { fontSize: 13, fontFamily: 'DMSansBold', flexShrink: 1 },
  largeValue: { fontSize: 30, fontFamily: 'DMSansSemiBold', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  value: { fontSize: 23, fontFamily: 'DMSansBold', fontVariant: ['tabular-nums'], letterSpacing: -0.45 },
  featuredValue: { fontSize: 42, letterSpacing: -1.4 },
  unit: { fontSize: 12, fontFamily: 'DMSansSemiBold' },
  disclosure: { fontSize: 16, fontFamily: 'DMSansBold' },
  progress: { gap: 6, marginTop: 4 },
  track: { height: 6, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  hint: { fontFamily: 'DMSans', fontSize: 12, lineHeight: 17 },
  bars: { height: 136, flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingTop: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: 'transparent' },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  inputs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputCell: { flexBasis: 115, flexGrow: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  editorOverlay: { flex: 1, backgroundColor: '#00000088' },
  editorScroll: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  editor: { width: '100%', maxWidth: 480, alignSelf: 'center', borderRadius: 26, padding: 20, gap: 18 },
});

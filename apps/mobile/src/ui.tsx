import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TextInputProps } from 'react-native';
import { Icon, type IconName } from './icon';
import { useReducedMotion } from './motion';
import { useTheme } from './theme';
import { readProfile } from './profile';

const light = {
  background: '#FFFFFF', card: '#FFFFFF', text: '#171717', muted: '#646464',
  line: '#E5E5E5', edge: '#858585', accent: '#800000', soft: '#FFF0F1',
  movement: '#A51D3D', energy: '#BF4B00', training: '#0047AB',
  protein: '#800000', carbohydrate: '#946600', fat: '#167344',
  success: '#167344', warning: '#946600', error: '#B42318',
  teal: '#147D79', tealSoft: '#E5F5EF', orange: '#A75A13', orangeSoft: '#FFF0DE',
  purple: '#7350B5', purpleSoft: '#F1EBFC', blue: '#0047AB', blueSoft: '#EAF1FC',
  track: '#E8E8E8',
};
const dark: typeof light = {
  background: '#000000', card: '#000000', text: '#FFFFFF', muted: '#B5B5B5',
  line: '#303030', edge: '#808080', accent: '#FF8A9B', soft: '#290C12',
  movement: '#FF647F', energy: '#FF941F', training: '#6598FF',
  protein: '#FF8A9B', carbohydrate: '#E9BC5F', fat: '#70D9A2',
  success: '#70D9A2', warning: '#E9BC5F', error: '#FF8A80',
  teal: '#72D5C2', tealSoft: '#193B35', orange: '#FFBE75', orangeSoft: '#432F1E',
  purple: '#C9AEFF', purpleSoft: '#322644', blue: '#6598FF', blueSoft: '#24334C',
  track: '#303030',
};

export const maroon = '#800000';
export const plum = '#681F30';
export const wine = '#381016';

export function usePalette() {
  return useTheme().scheme === 'dark' ? dark : light;
}

export type Tone = 'teal' | 'orange' | 'purple' | 'blue';

export function IconBadge({ name, tone = 'teal', small = false }: { name: IconName; tone?: Tone; small?: boolean }) {
  const colors = usePalette();
  return <View style={[styles.iconBadge, small && styles.smallBadge, { backgroundColor: colors[`${tone}Soft`] }]}>
    <Icon name={name} color={colors[tone]} size={small ? 17 : 22} />
  </View>;
}

export function useLocalData<T>(read: () => T) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  const refresh = useCallback(() => {
    try {
      setData(read());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [read]);
  useFocusEffect(refresh);
  return { data, failed, refresh };
}

type PageAction = { label: string; onPress: () => void; disabled?: boolean; resume?: boolean };
const destinations = [
  { key: 'today', path: '/', label: 'Overview', icon: 'today' },
  { key: 'activity', path: '/activity', label: 'Activity', icon: 'activity' },
  { key: 'nutrition', path: '/nutrition', label: 'Nutrition', icon: 'nutrition' },
  { key: 'history', path: '/history', label: 'Workouts', icon: 'workouts' },
] as const;
type Destination = typeof destinations[number]['key'] | 'settings';

export function useDesktopLayout() {
  const { width, fontScale } = useWindowDimensions();
  return width >= 960 && fontScale < 1.4;
}

function Wordmark() {
  const colors = usePalette();
  return (
    <View style={styles.brand}>
      <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={styles.markText}>HI</Text>
      </View>
      <Text style={[styles.wordmark, { color: colors.text }]}>HypertrophyIQ</Text>
    </View>
  );
}

function SettingsButton({ selected, onPress }: { selected: boolean; onPress: () => void }) {
  const colors = usePalette();
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel="Settings" accessibilityState={{ selected }}
    {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
    onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => ({ width: 48, height: 48, flexShrink: 0, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center', backgroundColor: selected || pressed ? colors.soft : 'transparent',
      ...(focused ? { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid' as const } : {}),
    })}><Icon name="settings" color={selected ? colors.accent : colors.muted} size={22} /></Pressable>;
}

function ProfileButton() {
  const router = useRouter();
  const colors = usePalette();
  const { data } = useLocalData(readProfile);
  return <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.navigate('/profile')}
    style={({ pressed }) => ({ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.soft : 'transparent' })}>
    <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: 'ManropeSemiBold', fontSize: 14, color: colors.accent }}>{data?.name.slice(0, 1).toLocaleUpperCase() || 'P'}</Text>
    </View>
  </Pressable>;
}

function NavigationItem({ label, icon, desktop, selected, onPress, disabled = false, primary = false, accessibilityLabel }: {
  label: string; icon: IconName; desktop?: boolean; selected?: boolean; onPress: () => void;
  disabled?: boolean; primary?: boolean; accessibilityLabel?: string;
}) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const color = selected && desktop ? '#FFFFFF' : selected ? colors.accent : colors.muted;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ selected, disabled }} disabled={disabled}
      {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
      onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.navItem, desktop ? styles.railItem : styles.mobileItem, {
        backgroundColor: selected && desktop ? wine : hovered || pressed ? colors.soft : 'transparent', opacity: disabled ? 0.55 : 1,
      }, focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid' }]}>
      {primary ? <View style={[styles.dockAdd, { backgroundColor: hovered ? plum : maroon }]}>
        <Icon name={icon} size={19} color="#FFFFFF" />
      </View> : <Icon name={icon} size={20} color={color} />}
      <Text style={[styles.navLabel, { color: primary ? colors.accent : color }, desktop && styles.railLabel]}>{label}</Text>
    </Pressable>
  );
}

export function Page({ children, tab, action, day, onToday }: {
  children: ReactNode; tab?: Destination; action?: PageAction; day?: string; onToday?: () => void;
}) {
  const colors = usePalette();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const desktop = useDesktopLayout() && Boolean(tab);
  const [quickEntry, setQuickEntry] = useState(false);
  const reduced = useReducedMotion();
  const compactAction = Boolean(!desktop && tab && action && width >= 300 && fontScale <= 1.3);
  const navigation = tab ? destinations.map(destination => (
    <NavigationItem key={destination.key} label={destination.label} icon={destination.icon}
      desktop={desktop} selected={destination.key === tab}
      onPress={() => {
        if (destination.key === tab) {
          if (tab === 'today') onToday?.();
          return;
        }
        router.replace({ pathname: destination.path, params: day ? { day } : undefined });
      }} />
  )) : null;
  if (compactAction && action) navigation?.splice(2, 0, <NavigationItem key="log" primary label="Add"
    icon="add" accessibilityLabel="Add entry" onPress={() => setQuickEntry(true)} disabled={action.disabled} />);
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
      {desktop && <View style={[styles.rail, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Wordmark />
        <Text style={[styles.railCaption, { color: colors.muted }]}>JOURNAL</Text>
        <View style={styles.railLinks} role="navigation" accessibilityLabel="Main navigation">{navigation}</View>
        <View style={styles.railAction}>
          <NavigationItem desktop label="Settings" icon="settings" selected={tab === 'settings'}
            onPress={() => router.replace({ pathname: '/settings', params: day ? { day } : undefined })} />
          {action && <Button label="Add entry" icon="add" primary disabled={action.disabled} onPress={() => setQuickEntry(true)} />}
        </View>
      </View>}
      <View style={styles.workspace}>
        {!desktop && <View style={[styles.bar, { backgroundColor: colors.background }]}>
          <View style={styles.header}><Wordmark /><View style={{ flexDirection: 'row' }}><ProfileButton />{tab && <SettingsButton selected={tab === 'settings'}
            onPress={() => router.replace({ pathname: '/settings', params: day ? { day } : undefined })} />}</View></View>
        </View>}
        <ScrollView role="main" contentContainerStyle={[styles.content, desktop && styles.wide, desktop && tab !== 'today' && styles.detailContent]} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          {children}
        </ScrollView>
        {!desktop && (tab || action) && (
          <View style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.line, borderTopWidth: 1 }]}>
            <View style={styles.dock}>
              {action && !compactAction && <Button {...action} label={tab ? 'Add entry' : action.label}
                onPress={tab ? () => setQuickEntry(true) : action.onPress} icon={tab ? 'add' : 'check'} primary />}
              {tab && <View style={[styles.nav, !compactAction && styles.wrapNav]} role="navigation" accessibilityLabel="Main navigation">{navigation}</View>}
            </View>
          </View>
        )}
      </View>
      <Modal visible={quickEntry} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setQuickEntry(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close add entry" accessibilityRole="button" onPress={() => setQuickEntry(false)} />
          <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.sheetHeader}><Heading>Add an entry</Heading><Button icon="close" label="Close" quiet onPress={() => setQuickEntry(false)} /></View>
            <Copy>Save to the date you’re viewing.</Copy>
            <ActionRow icon="workouts" tone="purple" title={action?.resume ? 'Resume workout' : 'Log workout'} detail="Exercises, reps, and weights"
              onPress={() => { setQuickEntry(false); action?.onPress(); }} />
            <ActionRow icon="nutrition" tone="teal" title="Enter macros" detail="Protein, carbs, and fat"
              onPress={() => { setQuickEntry(false); router.navigate({ pathname: '/nutrition', params: { day, edit: 'macros' } }); }} />
            <ActionRow icon="target" tone="orange" title="Daily goals" detail="Set your activity and nutrition targets"
              onPress={() => { setQuickEntry(false); router.navigate({ pathname: '/activity', params: { day, metric: 'goals' } }); }} />
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function Title({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  const colors = usePalette();
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={[styles.eyebrow, { color: colors.accent }]}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      {subtitle ? <Copy>{subtitle}</Copy> : null}
    </View>
  );
}

export function Heading({ children, onDark = false, prominent = false }: { children: string; onDark?: boolean; prominent?: boolean }) {
  const colors = usePalette();
  const level = Platform.OS === 'web' ? { 'aria-level': 2 } : {};
  return <Text accessibilityRole="header" {...level} style={[styles.sectionTitle,
    onDark ? styles.sectionOnDark : { color: colors.text }, prominent && { fontFamily: 'ManropeBold', fontSize: 23, letterSpacing: -0.5 }]}>{children}</Text>;
}

export function Copy({ children, alert = false, status = false }: { children: ReactNode; alert?: boolean; status?: boolean }) {
  const colors = usePalette();
  return (
    <Text role={alert ? 'alert' : status ? 'status' : undefined} accessibilityLiveRegion={alert || status ? 'polite' : undefined}
      style={[styles.copy, { color: alert ? colors.accent : colors.muted }]}>
      {children}
    </Text>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const colors = usePalette();
  return <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>{children}</View>;
}

export function Button({ label, onPress, primary = false, selected, disabled = false, quiet = false, accessibilityLabel, icon, labelSize }: {
  label: string; onPress: () => void; primary?: boolean; selected?: boolean; disabled?: boolean; quiet?: boolean; accessibilityLabel?: string;
  icon?: IconName; labelSize?: number;
}) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const color = primary ? '#FFFFFF' : colors.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ selected, disabled }} disabled={disabled}
      {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
      onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={({ pressed }) => [
        styles.button, {
          backgroundColor: primary ? (pressed || hovered ? plum : maroon) :
            (pressed || hovered || selected ? colors.soft : quiet ? 'transparent' : colors.card),
          borderColor: primary ? maroon : quiet ? 'transparent' : colors.edge,
          opacity: disabled ? 0.55 : 1,
        },
        focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
      ]}>
      {icon && <Icon name={icon} size={17} color={color} />}
      <Text style={[styles.buttonLabel, { color }, selected && styles.selected, labelSize ? { fontSize: labelSize } : null]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, errorText, ...props }: TextInputProps & { label: string; errorText?: string }) {
  const colors = usePalette();
  const { scheme } = useTheme();
  const id = useId();
  const input = useRef<TextInput>(null);
  useEffect(() => { if (errorText) input.current?.focus(); }, [errorText]);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text>
      <TextInput ref={input} keyboardAppearance={scheme} {...props} accessibilityLabel={props.accessibilityLabel ?? label}
        aria-invalid={Boolean(errorText)} aria-describedby={errorText ? id : undefined}
        accessibilityHint={errorText || props.accessibilityHint} placeholderTextColor={colors.muted}
        style={[styles.input, { backgroundColor: colors.background, borderColor: colors.edge, color: colors.text }]} />
      {errorText ? <Text nativeID={id} role="alert" accessibilityLiveRegion="polite"
        style={[styles.copy, { color: colors.accent }]}>{errorText}</Text> : null}
    </View>
  );
}

export function ActionRow({ title, detail, trailing = '›', onPress, label, expanded, disabled = false, icon, tone }: {
  title: string; detail?: string; trailing?: string; onPress: () => void; label?: string; expanded?: boolean; disabled?: boolean;
  icon?: IconName; tone?: Tone;
}) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? (detail ? title + ', ' + detail : title)}
      accessibilityState={{ expanded, disabled }} aria-expanded={expanded} disabled={disabled} onPress={onPress}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.actionRow, { backgroundColor: pressed || hovered ? colors.soft : colors.card, borderColor: colors.line },
        focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
      {icon && <IconBadge name={icon} tone={tone} />}
      <View style={styles.rowBody}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        {detail ? <Copy>{detail}</Copy> : null}
      </View>
      {trailing === '›' ? <Icon name="next" color={colors.accent} size={17} /> :
        <Text style={[styles.rowTrailing, { color: colors.accent }]}>{trailing}</Text>}
    </Pressable>
  );
}

export function WorkoutCard({ day, exerciseCount, setCount, onPress }: {
  day: string; exerciseCount: number; setCount: number; onPress: () => void;
}) {
  const details = exerciseCount + (exerciseCount === 1 ? ' exercise' : ' exercises') +
    ' · ' + setCount + (setCount === 1 ? ' set' : ' sets');
  return <ActionRow icon="workouts" tone="purple" title={day} detail={details} onPress={onPress} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, flexDirection: 'row' },
  workspace: { flex: 1, minWidth: 0 },
  bar: { width: '100%' },
  header: { width: '100%', maxWidth: 600, alignSelf: 'center', minHeight: 50, paddingLeft: 16, paddingRight: 8, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  rail: { width: 205, borderRightWidth: 1, padding: 14, paddingTop: 22, gap: 10 },
  railCaption: { fontSize: 10, letterSpacing: 1.3, fontFamily: 'ManropeBold', marginTop: 24, marginLeft: 8 },
  railLinks: { gap: 4 },
  railAction: { marginTop: 'auto', paddingTop: 12, gap: 12 },
  mark: { backgroundColor: maroon, borderRadius: 3, paddingHorizontal: 7, paddingVertical: 5 },
  markText: { color: '#FFFFFF', fontSize: 13, fontFamily: 'ManropeBold' },
  wordmark: { flexShrink: 1, fontSize: 17, fontFamily: 'ManropeBold', letterSpacing: -0.5 },
  content: { padding: 16, paddingTop: 6, paddingBottom: 20, gap: 10, width: '100%', maxWidth: 600, alignSelf: 'center' },
  wide: { maxWidth: 1210, paddingHorizontal: 26, paddingTop: 25, gap: 15 },
  dock: { width: '100%', maxWidth: 550, alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 5, gap: 4 },
  nav: { flexDirection: 'row', gap: 3 },
  wrapNav: { flexWrap: 'wrap' },
  navItem: { minHeight: 48, borderRadius: 12, alignItems: 'center', gap: 9 },
  railItem: { flexDirection: 'row', paddingHorizontal: 12 },
  mobileItem: { flexBasis: 0, flexGrow: 1, minWidth: 48, justifyContent: 'center', gap: 2, paddingHorizontal: 1, paddingVertical: 3 },
  dockAdd: { height: 40, width: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  navLabel: { fontSize: 11, fontFamily: 'ManropeBold', flexShrink: 1, textAlign: 'center' },
  railLabel: { fontSize: 14 },
  heading: { gap: 3 },
  eyebrow: { fontSize: 11, fontFamily: 'ManropeBold', letterSpacing: 1.5, textTransform: 'uppercase' },
  title: { fontSize: 28, fontFamily: 'ManropeBold', letterSpacing: -0.7 },
  sectionTitle: { fontSize: 18, fontFamily: 'ManropeSemiBold', letterSpacing: -0.4 },
  sectionOnDark: { color: '#FFF6F3', fontSize: 21, letterSpacing: -0.45 },
  copy: { fontFamily: 'Manrope', fontSize: 13, lineHeight: 19 },
  card: { paddingVertical: 10, gap: 10, borderTopWidth: 1 },
  button: { minHeight: 48, minWidth: 48, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', gap: 7, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 4 },
  buttonLabel: { fontSize: 14, fontFamily: 'ManropeBold', textAlign: 'center', flexShrink: 1 },
  selected: { fontFamily: 'ManropeBold' },
  actionRow: { flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingVertical: 10, paddingHorizontal: 0, gap: 12, borderBottomWidth: 1 },
  rowBody: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontSize: 15, fontFamily: 'ManropeBold' },
  rowTrailing: { fontSize: 16, fontFamily: 'ManropeBold' },
  field: { gap: 4, flexShrink: 1, minWidth: 0 },
  fieldLabel: { fontSize: 14, fontFamily: 'ManropeSemiBold' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 10, fontSize: 16, fontFamily: 'Manrope' },
  iconBadge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  smallBadge: { width: 30, height: 30, borderRadius: 10 },
  detailContent: { maxWidth: 850 },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#17142688' },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 20, gap: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { AppModal as Modal } from './app-modal';
import { setDocumentTitle } from './document-title';
import { SafeAreaView } from './safe-area';
import type { TextInputInstance, TextInputProps, ViewStyle } from 'react-native';
import { Icon, type IconName } from './icon';
import { TabScene, useReducedMotion } from './motion';
import { useTheme } from './theme';
import { readProfile } from './profile';
import { CascadeScrollView } from './scroll-cascade';
import { labelCase } from './label-case';
import { GlassBackdrop, GlassSheen, useGlass } from './glass';

const light = {
  background: '#EBECF0', card: '#F4F4F7', text: '#19171C', muted: '#67616D',
  line: '#E5E5E5', edge: '#858585', accent: '#800000', soft: '#FFF0F1',
  movement: '#A51D3D', energy: '#A43F00', training: '#0047AB',
  protein: '#800000', carbohydrate: '#845900', fat: '#167344',
  success: '#167344', warning: '#946600', error: '#B42318',
  teal: '#147D79', tealSoft: '#E5F5EF', orange: '#A75A13', orangeSoft: '#FFF0DE',
  purple: '#7350B5', purpleSoft: '#F1EBFC', blue: '#0047AB', blueSoft: '#EAF1FC',
  track: '#E8E8E8',
  surface: '#F4F4F6', hover: '#FAFAFC',
  movementSoft: '#FFF0F1', energySoft: '#FFF3E8', trainingSoft: '#EDF2FC',
};
const dark: typeof light = {
  background: '#252329', card: '#353139', text: '#FFFFFF', muted: '#DED9E3',
  line: '#5A525F', edge: '#A49AAE', accent: '#FFA6B2', soft: '#290C12',
  movement: '#FF647F', energy: '#FFB56B', training: '#9FBAFF',
  protein: '#FFA6B2', carbohydrate: '#E9BC5F', fat: '#70D9A2',
  success: '#70D9A2', warning: '#E9BC5F', error: '#FF8A80',
  teal: '#72D5C2', tealSoft: '#193B35', orange: '#FFBE75', orangeSoft: '#432F1E',
  purple: '#C9AEFF', purpleSoft: '#322644', blue: '#6598FF', blueSoft: '#24334C',
  track: '#303030',
  surface: '#1C1C1E', hover: '#2C2C2E',
  movementSoft: '#290C12', energySoft: '#2B1D11', trainingSoft: '#142039',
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
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    window.addEventListener('storage', refresh);
    window.addEventListener('hypertrophyiq-data-changed', refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('hypertrophyiq-data-changed', refresh); };
  }, [refresh]);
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

function Wordmark({ compact = false }: { compact?: boolean }) {
  const colors = usePalette();
  return (
    <View style={styles.brand}>
      <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={styles.markText}>HI</Text>
      </View>
      {!compact && <Text style={[styles.wordmark, { color: colors.text }]}>HypertrophyIQ</Text>}
    </View>
  );
}

export function SettingsButton({ selected, onPress }: { selected: boolean; onPress: () => void }) {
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

export function ProfileButton() {
  const router = useRouter();
  const colors = usePalette();
  const { data } = useLocalData(readProfile);
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.navigate('/profile')}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.profileButton, { backgroundColor: pressed ? colors.soft : 'transparent' },
      focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid' }]}>
    <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.edge, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: 'DMSansSemiBold', fontSize: 18, color: colors.text }}>{data?.name.slice(0, 1).toLocaleUpperCase() || 'P'}</Text>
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
        backgroundColor: selected && desktop ? wine : hovered || pressed ? colors.hover : 'transparent', opacity: disabled ? 0.55 : 1,
      }, primary && !desktop && { flexBasis: 64, flexGrow: 0, minWidth: 64 }, focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid' }]}>
      {primary ? <View style={[styles.dockAdd, desktop && { width: 48, height: 48, borderRadius: 24 }, { backgroundColor: maroon }]}>
        <Icon name={icon} size={desktop ? 23 : 30} color="#FFFFFF" />
      </View> : <Icon name={icon} size={desktop ? 23 : 25} color={color} />}
      {!primary && !desktop && <Text style={[styles.navLabel, { color }]}>{label}</Text>}
    </Pressable>
  );
}

export function Page({ children, tab, action, day, onToday }: {
  children: ReactNode; tab?: Destination; action?: PageAction; day?: string; onToday?: () => void;
}) {
  const colors = usePalette();
  useFocusEffect(useCallback(() => { if (tab === 'today') setDocumentTitle('Overview'); }, [tab]));
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const desktop = useDesktopLayout() && Boolean(tab);
  const [quickEntry, setQuickEntry] = useState(false);
  const [dockHeight, setDockHeight] = useState(96);
  const reduced = useReducedMotion();
  const glass = useGlass(true);
  const floatingDock = !desktop && fontScale <= 1.3;
  const compactAction = Boolean(!desktop && tab && action && width >= (Platform.OS === 'android' ? 340 : 320) && fontScale <= 1.3);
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
    <SafeAreaView style={[styles.page, desktop && { padding: 28 }, { backgroundColor: colors.background }]}>
      <GlassBackdrop />
      <View style={[styles.appFrame, desktop && styles.desktopFrame, { borderColor: colors.text === '#FFFFFF' ? '#FFFFFF20' : '#FFFFFFE8', backgroundColor: colors.text === '#FFFFFF' ? '#FFFFFF08' : '#FFFFFF35' }]}>
      {desktop && <View style={[styles.rail, glass]}>
        <GlassSheen radius={28} />
        <Wordmark compact />
        <View style={styles.railLinks} role="navigation" accessibilityLabel="Main navigation">{navigation}</View>
        <View style={styles.railAction}>
          <NavigationItem desktop label="Settings" icon="settings" selected={tab === 'settings'}
            onPress={() => router.replace({ pathname: '/settings', params: day ? { day } : undefined })} />
          {action && <NavigationItem desktop primary label="Add entry" icon="add" disabled={action.disabled} onPress={() => setQuickEntry(true)} />}
        </View>
      </View>}
      <View style={styles.workspace}>
        {!desktop && tab !== 'today' && <View style={styles.bar}>
          <View style={styles.header}><Wordmark /><View style={{ flexDirection: 'row' }}><ProfileButton />{tab && <SettingsButton selected={tab === 'settings'}
            onPress={() => router.replace({ pathname: '/settings', params: day ? { day } : undefined })} />}</View></View>
        </View>}
        <TabScene tabIndex={tab ? tab === 'settings' ? 4 : destinations.findIndex(destination => destination.key === tab) : undefined}>
        <CascadeScrollView role="main" style={Platform.OS === 'web' && floatingDock && (tab || action) ? { scrollPaddingBottom: dockHeight + 24 } as ViewStyle : undefined}
          contentContainerStyle={[styles.content, desktop && styles.wide, desktop && tab !== 'today' && styles.detailContent,
          floatingDock && (tab || action) ? { paddingBottom: dockHeight + 36 } : undefined]} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets>
          {children}
        </CascadeScrollView>
        </TabScene>
        {!desktop && (tab || action) && (
          <View pointerEvents="box-none" onLayout={event => setDockHeight(event.nativeEvent.layout.height)} style={floatingDock ? styles.floatingBar : styles.bar}>
            <View style={[styles.dock, glass]}>
              <GlassSheen radius={30} />
              {action && !compactAction && <Button {...action} label={tab ? 'Add entry' : action.label}
                onPress={tab ? () => setQuickEntry(true) : action.onPress} icon={tab ? 'add' : 'check'} primary />}
              {tab && <View style={[styles.nav, !compactAction && styles.wrapNav]} role="navigation" accessibilityLabel="Main navigation">{navigation}</View>}
            </View>
          </View>
        )}
      </View>
      </View>
      <Modal label="Add an entry" visible={quickEntry} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={() => setQuickEntry(false)}>
        <View style={styles.sheetOverlay}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close add entry" accessibilityRole="button" onPress={() => setQuickEntry(false)} />
          <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: colors.card }]}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            <View accessibilityViewIsModal style={{ gap: 12 }}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.sheetHandle, { backgroundColor: colors.edge }]} />
            <View style={styles.sheetHeader}><Heading>Add an entry</Heading><Button icon="close" label="Close" quiet onPress={() => setQuickEntry(false)} /></View>
            <Copy>Save to the date you’re viewing.</Copy>
            <ActionRow icon="workouts" tone="purple" title={action?.resume ? 'Resume workout' : 'Log workout'} detail="Exercises, reps, and weights"
              onPress={() => { setQuickEntry(false); action?.onPress(); }} />
            <ActionRow icon="nutrition" tone="teal" title="Enter macros" detail="Protein, carbs, and fat"
              onPress={() => { setQuickEntry(false); router.navigate({ pathname: '/nutrition', params: { day, edit: 'macros' } }); }} />
            <ActionRow icon="target" tone="orange" title="Daily goals" detail="Set your activity and nutrition targets"
              onPress={() => { setQuickEntry(false); router.navigate({ pathname: '/activity', params: { day, metric: 'goals' } }); }} />
            </View></ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export function Title({ title, subtitle, eyebrow, pageTitle = true }: { title: string; subtitle?: string; eyebrow?: string; pageTitle?: boolean }) {
  const colors = usePalette();
  useFocusEffect(useCallback(() => { if (pageTitle) setDocumentTitle(labelCase(title)); }, [title, pageTitle]));
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={[styles.eyebrow, { color: colors.accent }]}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{labelCase(title)}</Text>
      {subtitle ? <Copy>{subtitle}</Copy> : null}
    </View>
  );
}

export function Heading({ children, onDark = false, prominent = false, preserveCase = false }: { children: string; onDark?: boolean; prominent?: boolean; preserveCase?: boolean }) {
  const colors = usePalette();
  const level = Platform.OS === 'web' ? { 'aria-level': 2 } : {};
  return <Text accessibilityRole="header" {...level} style={[styles.sectionTitle,
    onDark ? styles.sectionOnDark : { color: colors.text }, prominent && { fontFamily: 'DMSansBold', fontSize: 23, lineHeight: 30, letterSpacing: -0.5 }]}>{preserveCase ? children : labelCase(children)}</Text>;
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

export function Card({ children, inset = false }: { children: ReactNode; inset?: boolean }) {
  const colors = usePalette();
  const glass = useGlass();
  return <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line },
    inset && [styles.insetCard, glass]]}>{inset && <GlassSheen />}{children}</View>;
}

export function Button({ label, onPress, primary = false, selected, disabled = false, quiet = false, accessibilityLabel, icon, labelSize, compact = false, minWidth }: {
  label: string; onPress: () => void; primary?: boolean; selected?: boolean; disabled?: boolean; quiet?: boolean; accessibilityLabel?: string;
  icon?: IconName; labelSize?: number; compact?: boolean; minWidth?: number;
}) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const color = primary ? '#FFFFFF' : colors.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? labelCase(label)} accessibilityState={{ selected, disabled }} disabled={disabled}
      {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : {})}
      onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={({ pressed }) => [
        styles.button, compact && styles.compactButton, minWidth !== undefined && { minWidth }, {
          backgroundColor: primary ? maroon :
            (pressed || hovered || selected ? colors.soft : quiet ? 'transparent' : colors.card),
          borderColor: primary ? maroon : selected ? colors.accent : quiet ? 'transparent' : colors.edge,
          opacity: disabled ? 0.55 : 1,
        },
        focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
      ]}>
      {icon && <Icon name={icon} size={17} color={color} />}
      <Text style={[styles.buttonLabel, { color }, selected && styles.selected, labelSize ? { fontSize: labelSize } : null]}>{labelCase(label)}</Text>
    </Pressable>
  );
}

export function Field({ label, errorText, inputRef, ...props }: TextInputProps & { label: string; errorText?: string; inputRef?: RefObject<TextInputInstance | null> }) {
  const colors = usePalette();
  const { scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  const fallbackInput = useRef<TextInputInstance>(null);
  const input = inputRef ?? fallbackInput;
  useEffect(() => { if (errorText) input.current?.focus(); }, [errorText]);
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.text }]}>{labelCase(label)}</Text>
      <TextInput ref={input} keyboardAppearance={scheme} {...props} accessibilityLabel={props.accessibilityLabel ?? labelCase(label)}
        aria-invalid={Boolean(errorText)} aria-describedby={errorText ? id : undefined}
        accessibilityHint={errorText || props.accessibilityHint} placeholderTextColor={colors.muted}
        onFocus={event => { setFocused(true); props.onFocus?.(event); }}
        onBlur={event => { setFocused(false); props.onBlur?.(event); }}
        selectionColor={colors.accent}
        style={[styles.input, { backgroundColor: colors.background, borderColor: focused || errorText ? colors.accent : colors.edge, color: colors.text },
          focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]} />
      {errorText ? <Text nativeID={id} role="alert" accessibilityLiveRegion="polite"
        style={[styles.copy, { color: colors.accent }]}>{errorText}</Text> : null}
    </View>
  );
}

export function ActionRow({ title, detail, trailing = '›', onPress, label, expanded, disabled = false, icon, tone, compact = false }: {
  title: string; detail?: string; trailing?: string; onPress: () => void; label?: string; expanded?: boolean; disabled?: boolean;
  icon?: IconName; tone?: Tone; compact?: boolean;
}) {
  const colors = usePalette();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? (detail ? title + ', ' + detail : title)}
      accessibilityState={{ expanded, disabled }} aria-expanded={expanded} disabled={disabled} onPress={onPress}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.actionRow, { backgroundColor: pressed || hovered ? colors.hover : 'transparent', borderColor: colors.line },
        focused && { outlineColor: colors.accent, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 }]}>
      {icon && <IconBadge name={icon} tone={tone} />}
      <View style={[styles.rowBody, compact && styles.compactRowBody]}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{labelCase(title)}</Text>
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
  page: { flex: 1 },
  appFrame: { flex: 1, minHeight: 0, flexDirection: 'row', margin: 8, borderWidth: 1.5, borderRadius: 36, borderCurve: 'continuous', overflow: 'hidden' },
  desktopFrame: { margin: 0, width: '100%', maxWidth: 1540, alignSelf: 'center' },
  workspace: { flex: 1, minWidth: 0 },
  bar: { width: '100%' },
  header: { width: '100%', maxWidth: 600, alignSelf: 'center', minHeight: 56, paddingLeft: 16, paddingRight: 8, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  profileButton: { minWidth: 48, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  rail: { width: 76, margin: 12, marginRight: 0, borderRadius: 28, borderCurve: 'continuous', padding: 10, paddingTop: 20, alignItems: 'center', gap: 36 },
  railLinks: { gap: 14, width: '100%' },
  railAction: { marginTop: 'auto', paddingTop: 12, gap: 12 },
  mark: { backgroundColor: maroon, borderRadius: 10, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#FFFFFF', fontSize: 13, fontFamily: 'DMSansBold' },
  wordmark: { flexShrink: 1, fontSize: 16, fontFamily: 'DMSansBold', letterSpacing: -0.4 },
  content: { padding: 18, paddingTop: 26, paddingBottom: 28, gap: 22, width: '100%', maxWidth: 680, alignSelf: 'center' },
  wide: { maxWidth: 1330, paddingHorizontal: 32, paddingTop: 28, gap: 24 },
  floatingBar: { position: 'absolute', bottom: 8, left: 0, right: 0, width: '100%' },
  dock: { width: '96%', maxWidth: 580, alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 12, marginBottom: 6, marginTop: 6, borderRadius: 34, borderCurve: 'continuous', gap: 6 },
  nav: { flexDirection: 'row', gap: 4 },
  wrapNav: { flexWrap: 'wrap' },
  navItem: { minHeight: 48, borderRadius: 18, alignItems: 'center', gap: 9 },
  railItem: { width: 52, minHeight: 52, justifyContent: 'center' },
  mobileItem: { flexBasis: 0, flexGrow: 1, minWidth: Platform.OS === 'android' ? 48 : 44, justifyContent: 'center', gap: 7, paddingHorizontal: 1, paddingVertical: 7 },
  dockAdd: { height: 64, width: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 6px 16px rgba(70,0,12,0.18)' },
  navLabel: { fontSize: 11, fontFamily: 'DMSansSemiBold', flexShrink: 1, textAlign: 'center' },
  railLabel: { fontSize: 14 },
  heading: { gap: 6 },
  eyebrow: { fontSize: 11, fontFamily: 'DMSansBold', letterSpacing: 1.5, textTransform: 'uppercase' },
  title: { width: '100%', textAlign: 'center', fontSize: 28, lineHeight: 36, fontFamily: 'DMSansBold', letterSpacing: -0.5 },
  sectionTitle: { width: '100%', textAlign: 'center', fontSize: 18, fontFamily: 'DMSansSemiBold', letterSpacing: -0.3 },
  sectionOnDark: { color: '#FFF6F3', fontSize: 21, letterSpacing: -0.45 },
  copy: { fontFamily: 'DMSans', fontSize: 13, lineHeight: 19 },
  card: { paddingVertical: 18, gap: 12, borderTopWidth: StyleSheet.hairlineWidth },
  insetCard: { borderTopWidth: 0, padding: 18, borderRadius: 20, borderCurve: 'continuous' },
  button: { minHeight: 48, minWidth: 48, maxWidth: '100%', paddingVertical: 11, paddingHorizontal: 14, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 12, borderCurve: 'continuous' },
  buttonLabel: { fontSize: 14, fontFamily: 'DMSansBold', textAlign: 'center', flexShrink: 1 },
  compactButton: { minHeight: 48, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10 },
  selected: { fontFamily: 'DMSansBold' },
  actionRow: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: 14, paddingHorizontal: 2, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderRadius: 8 },
  rowBody: { flex: 1, minWidth: 0, gap: 4 },
  compactRowBody: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 16, rowGap: 4 },
  rowTitle: { fontSize: 15, fontFamily: 'DMSansSemiBold' },
  rowTrailing: { fontSize: 16, fontFamily: 'DMSansBold' },
  field: { gap: 7, flexShrink: 1, minWidth: 0 },
  fieldLabel: { fontSize: 14, fontFamily: 'DMSansSemiBold' },
  input: { minHeight: 50, borderWidth: 1, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, fontSize: 16, fontFamily: 'DMSans', fontVariant: ['tabular-nums'] },
  iconBadge: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  smallBadge: { width: 30, height: 30, borderRadius: 10 },
  detailContent: { maxWidth: 850 },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000088' },
  sheet: { width: '100%', maxWidth: 520, maxHeight: '90%', alignSelf: 'center', padding: 20, paddingTop: 10, gap: 12, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous' },
  sheetHandle: { width: 32, height: 4, borderRadius: 2, alignSelf: 'center' },
  sheetHeader: { alignItems: 'center', gap: 8 },
});

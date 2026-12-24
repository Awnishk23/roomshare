// Small building blocks shared by every screen.
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Modal as RNModal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, avatarColor } from '../theme';

export function Screen({ children, scroll = true, edges = ['bottom'], style }) {
  const body = scroll
    ? <ScrollView contentContainerStyle={[s.pad, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    : <View style={[s.pad, { flex: 1 }, style]}>{children}</View>;
  return (
    <SafeAreaView style={s.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.wrap}>{body}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const H1 = (p) => <Text accessibilityRole="header" {...p} style={[s.h1, p.style]} />;
export const H2 = (p) => <Text accessibilityRole="header" {...p} style={[s.h2, p.style]} />;
export const H3 = (p) => <Text accessibilityRole="header" {...p} style={[s.h3, p.style]} />;
export const P = (p) => <Text {...p} style={[s.p, p.style]} />;
export const Hint = (p) => <Text {...p} style={[s.hint, p.style]} />;
export const Label = (p) => <Text {...p} style={[s.label, p.style]} />;
export const Err = ({ children }) => (children ? <Text accessibilityLiveRegion="polite" style={s.err}>{children}</Text> : null);

export function Button({ title, onPress, kind = 'primary', small, disabled, busy, style, accessibilityLabel }) {
  const k = { primary: [s.btn, s.btnPrimary, s.btnTextLight], ghost: [s.btn, s.btnGhost, s.btnTextDark], accent: [s.btn, s.btnAccent, s.btnTextLight], sun: [s.btn, s.btnPrimary, s.btnTextSun] }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!(disabled || busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [k[0], k[1], small && s.btnSmall, (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {busy ? <ActivityIndicator color={kind === 'ghost' ? C.ink : '#fff'} /> : <Text style={[s.btnText, k[2], small && { fontSize: 15 }]}>{title}</Text>}
    </Pressable>
  );
}

export const Row = ({ children, style }) => <View style={[s.row, style]}>{children}</View>;

export function Chip({ label, on, onPress, disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={[s.chip, on && s.chipOn, disabled && { opacity: 0.5 }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Chips({ options, value, onChange, multi, max }) {
  // options: array of strings (value = index) or [{label, value}]
  const items = options.map((o, i) => (typeof o === 'string' ? { label: o, value: i } : o));
  const isOn = (v) => (multi ? value.includes(v) : value === v);
  const press = (v) => {
    if (!multi) return onChange(v);
    if (value.includes(v)) return onChange(value.filter((x) => x !== v));
    if (max && value.length >= max) return onChange([...value.slice(1), v]);
    onChange([...value, v]);
  };
  return <View style={s.chips}>{items.map((o) => <Chip key={String(o.value)} label={o.label} on={isOn(o.value)} onPress={() => press(o.value)} />)}</View>;
}

export function Segmented({ options, value, onChange, dangerIndex }) {
  return (
    <View style={s.seg} accessibilityRole="radiogroup">
      {options.map((o, i) => {
        const on = value === i;
        return (
          <Pressable key={o} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(i)}
            style={[s.segBtn, i < options.length - 1 && s.segDivider, on && { backgroundColor: i === dangerIndex ? C.acc : C.soft }]}>
            <Text style={[s.segText, on && { fontWeight: '700' }, on && i === dangerIndex && { color: '#fff' }]}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, hint, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor="#9a948a"
        {...props}
        accessibilityLabel={props.accessibilityLabel || label}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[s.input, focus && { borderColor: C.ink }, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]}
      />
      {hint ? <Hint style={{ marginTop: 4 }}>{hint}</Hint> : null}
    </View>
  );
}

// A one-line search box with a button to clear it.
export function SearchField({ label, placeholder, value, onChange }) {
  return (
    <View style={{ flex: 1, minWidth: 180 }}>
      <Field accessibilityLabel={label} placeholder={placeholder} value={value} onChangeText={onChange}
        inputMode="search" enterKeyHint="search" autoCorrect={false} autoCapitalize="none" autoComplete="off" maxLength={60} style={value ? { paddingRight: 48 } : null} />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={s.clear}>
          <Text style={{ fontSize: 18, color: C.mute }}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function Badge({ children, tone }) {
  const t = { ok: [s.badgeOk, { color: C.ok }], warn: [s.badgeWarn, { color: '#7a4d00' }], acc: [{ backgroundColor: C.acc, borderColor: C.acc }, { color: '#fff' }] }[tone] || [null, null];
  return <View style={[s.badge, t[0]]}><Text style={[s.badgeText, t[1]]}>{children}</Text></View>;
}

export const VerifiedBadge = ({ p }) => (p.verified ? <Badge tone="ok">✓ Verified at {p.company}</Badge> : <Badge tone="warn">Unverified</Badge>);

// Every load brings a new link to the same picture. Reusing the first link for a few
// hours lets the phone show the copy it already has instead of downloading it again.
const REUSE_MS = 5 * 60 * 60 * 1000;
const links = new Map();
function steadyLink(url) {
  if (!url || url.startsWith('data:')) return url;
  const file = url.split('?')[0];
  const seen = links.get(file);
  if (seen && Date.now() - seen.at < REUSE_MS) return seen.url;
  links.set(file, { url, at: Date.now() });
  return url;
}

// The person's picture, or their initial on a colour if they have none (or it fails
// to load). With zoom, tapping the picture opens it large.
export function Avatar({ p, size = 48, zoom }) {
  const [failed, setFailed] = useState(null);
  const [big, setBig] = useState(false);
  const uri = steadyLink(p.photo);
  const hasPhoto = !!uri && failed !== uri;
  const circle = (
    <View style={[s.av, { width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor(p.id) }]} accessibilityElementsHidden importantForAccessibility="no">
      {hasPhoto
        ? <Image source={{ uri }} onError={() => setFailed(uri)} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <Text style={{ fontSize: size / 2.4, fontWeight: '800', color: C.ink }}>{(p.name || '?').charAt(0)}</Text>}
    </View>
  );
  if (!zoom || !hasPhoto) return circle;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`See ${p.name}'s picture larger`} onPress={() => setBig(true)}>{circle}</Pressable>
      <Dialog visible={big} title={p.name} onClose={() => setBig(false)}>
        <Image source={{ uri }} accessibilityLabel={`${p.name}'s picture`} style={{ width: '100%', aspectRatio: 1, borderRadius: 14 }} />
        <Row><Button title="Close" onPress={() => setBig(false)} /></Row>
      </Dialog>
    </>
  );
}

export function Score({ value }) {
  return (
    <View style={s.score} accessibilityLabel={`${value} percent match`}>
      <Text style={s.scoreNum}>{value}</Text>
      <Text style={s.scoreSmall}>match</Text>
    </View>
  );
}

export function Progress({ value }) {
  return <View style={s.progress}><View style={[s.progressFill, { width: `${Math.round(value * 100)}%` }]} /></View>;
}

export function Bar({ label, value }) {
  return (
    <View style={s.barRow}>
      <Text style={s.barLabel}>{label}</Text>
      <View style={s.barTrack}><View style={[s.barFill, { width: `${Math.round(value * 100)}%` }]} /></View>
      <Text style={s.barPct}>{Math.round(value * 100)}%</Text>
    </View>
  );
}

export function Empty({ children }) {
  return <View style={s.empty}><Text style={s.hint}>{children}</Text></View>;
}

export function Loading() {
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={C.ink} size="large" /></View>;
}

// A simple dialog that works the same on phone and web.
export function Dialog({ visible, title, children, onClose }) {
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.modalBg} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.modalCard} accessibilityViewIsModal>
          {title ? <H3>{title}</H3> : null}
          {children}
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

export function Toggle({ title, hint, value, onChange, disabled }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: !!value, disabled: !!disabled }} onPress={() => !disabled && onChange(!value)} style={s.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.ink, fontSize: 16 }}>{title}</Text>
        {hint ? <Text style={s.hint}>{hint}</Text> : null}
      </View>
      <View style={[s.switch, value && { backgroundColor: C.ok }, disabled && { opacity: 0.4 }]}>
        <View style={[s.knob, value && { transform: [{ translateX: 20 }] }]} />
      </View>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  wrap: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  pad: { padding: 16, paddingBottom: 48 },
  h1: { fontSize: 32, fontWeight: '800', color: C.ink, lineHeight: 36, marginBottom: 10 },
  h2: { fontSize: 24, fontWeight: '700', color: C.ink, marginBottom: 6 },
  h3: { fontSize: 18, fontWeight: '700', color: C.ink, marginTop: 14, marginBottom: 6 },
  p: { fontSize: 16, lineHeight: 24, color: C.ink },
  hint: { fontSize: 14, lineHeight: 20, color: C.mute },
  label: { fontWeight: '600', fontSize: 15, color: C.ink, marginTop: 16, marginBottom: 6 },
  err: { color: C.err, marginTop: 10, fontSize: 15 },
  btn: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 6 },
  btnPrimary: { backgroundColor: C.ink, borderColor: C.ink },
  btnGhost: { backgroundColor: 'transparent', borderColor: C.ink },
  btnAccent: { backgroundColor: C.acc, borderColor: C.acc },
  btnText: { fontSize: 16, fontWeight: '600' },
  btnTextLight: { color: '#fff' },
  btnTextDark: { color: C.ink },
  btnTextSun: { color: C.sun },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 99, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 15, color: C.ink },
  seg: { flexDirection: 'row', borderWidth: 1.5, borderColor: C.line, borderRadius: 10, overflow: 'hidden', marginTop: 8 },
  segBtn: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segDivider: { borderRightWidth: 1, borderRightColor: C.line },
  segText: { fontSize: 14, color: C.ink, textAlign: 'center' },
  input: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, backgroundColor: C.card, fontSize: 16, color: C.ink },
  clear: { position: 'absolute', right: 2, top: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1.5, borderColor: C.line, borderRadius: 16, padding: 16, marginBottom: 14, backgroundColor: C.card },
  badge: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: C.line, backgroundColor: '#f6f3ee' },
  badgeOk: { backgroundColor: '#e5f4ea', borderColor: '#bfe3cd' },
  badgeWarn: { backgroundColor: '#fff3d6', borderColor: '#f3dc9e' },
  badgeText: { fontSize: 13, fontWeight: '600', color: C.ink },
  av: { alignItems: 'center', justifyContent: 'center' },
  score: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center' },
  scoreNum: { color: '#fff', fontWeight: '800', fontSize: 22, lineHeight: 24 },
  scoreSmall: { color: '#fff', fontSize: 11 },
  progress: { height: 8, backgroundColor: C.line, borderRadius: 99, overflow: 'hidden', marginTop: 4, marginBottom: 18 },
  progressFill: { height: 8, backgroundColor: C.acc },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  barLabel: { width: 150, fontSize: 14, color: C.ink },
  barTrack: { flex: 1, height: 8, backgroundColor: C.line, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: C.ok },
  barPct: { width: 42, textAlign: 'right', fontSize: 14, color: C.mute },
  empty: { padding: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, borderRadius: 14, marginBottom: 14 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: C.bg, borderRadius: 18, padding: 20, width: '100%', maxWidth: 440 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  switch: { width: 48, height: 28, borderRadius: 14, backgroundColor: C.line, padding: 4 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
});

// Date picker that works the same on Android, iPhone and web: step by days or weeks.
export function DateStepper({ value, onChange, min }) {
  const d = new Date((value || min) + 'T12:00:00');
  const fmt = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const shift = (n) => {
    const x = new Date(d); x.setDate(x.getDate() + n);
    const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (min && iso < min) return onChange(min);
    onChange(iso);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <Button kind="ghost" small title="−1 week" onPress={() => shift(-7)} accessibilityLabel="One week earlier" />
      <Button kind="ghost" small title="−1" onPress={() => shift(-1)} accessibilityLabel="One day earlier" />
      <View style={{ minWidth: 150, alignItems: 'center' }} accessibilityLiveRegion="polite"><Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{fmt}</Text></View>
      <Button kind="ghost" small title="+1" onPress={() => shift(1)} accessibilityLabel="One day later" />
      <Button kind="ghost" small title="+1 week" onPress={() => shift(7)} accessibilityLabel="One week later" />
    </View>
  );
}

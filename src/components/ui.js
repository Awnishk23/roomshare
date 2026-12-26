// Small building blocks shared by every screen.
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Modal as RNModal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { C, SHADOW, avatarColor, useWide } from '../theme';
import { Icon } from './icons';
import { HomeScene } from './scene';

// A page. The whole width scrolls, and the content sits in the middle.
// card: puts the content on a white card on wide screens. For forms and reading.
// art: on wide screens, shows the picture beside the content. For signing up and in.
export function Screen({ children, edges = ['bottom'], style, width = 720, card, art, scrollRef }) {
  const wide = useWide();
  const split = art && wide;
  const boxed = card && wide && !split;
  const plain = split || (card && !art && !wide);
  const body = (
    <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={[s.pad, s.center, { maxWidth: split ? 480 : width }, wide && s.padWide, wide && !split && { maxWidth: width + 48 }, split && { paddingTop: 56 }, style]} keyboardShouldPersistTaps="handled">
      {boxed ? <View style={[s.card, { padding: 32 }]}>{children}</View> : children}
    </ScrollView>
  );
  return (
    <SafeAreaView style={[s.screen, plain && { backgroundColor: C.bg }]} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1, flexDirection: 'row' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {split ? (
          <View style={s.art}>
            <Text style={s.artText}>Find a roommate who lives the way you do.</Text>
            <View style={{ flex: 1, justifyContent: 'flex-end' }}><HomeScene /></View>
          </View>
        ) : null}
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const H1 = (p) => <Text accessibilityRole="header" {...p} style={[s.h1, p.style]} />;
export const H2 = (p) => <Text accessibilityRole="header" {...p} style={[s.h2, p.style]} />;
export const H3 = (p) => <Text accessibilityRole="header" {...p} style={[s.h3, p.style]} />;

// The coloured panel at the top of a page.
// picture: on wide screens, shows the house instead of the icon.
export function PageHeading({ title, intro, icon, color = C.sun, style, picture }) {
  const wide = useWide();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: wide ? 28 : 20, marginBottom: 20, borderRadius: 24, backgroundColor: color }, style]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.acc, marginBottom: 16 }} />
        <Text accessibilityRole="header" style={{ fontSize: wide ? 40 : 32, lineHeight: wide ? 44 : 37, fontWeight: '800', letterSpacing: -1, color: C.ink }}>{title}</Text>
        {intro ? <Text style={{ fontSize: 16, lineHeight: 23, color: C.ink, marginTop: 10 }}>{intro}</Text> : null}
      </View>
      {picture && wide ? <View style={{ width: 230, height: 180, marginVertical: -28, marginRight: 12 }}><HomeScene /></View> : (
      <View style={{ width: wide ? 64 : 52, height: wide ? 64 : 52, borderRadius: wide ? 20 : 17, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={wide ? 28 : 23} color={C.sun} />
      </View>
      )}
    </View>
  );
}

// A smaller heading with an icon, for a part of a page.
export function SectionHeading({ title, icon, style }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginBottom: 12 }, style]}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: C.accSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={21} color={C.acc} /></View>
      <H3 style={{ flexShrink: 1, marginTop: 0, marginBottom: 0 }}>{title}</H3>
    </View>
  );
}

// Where you are in the 4 sign-up steps.
export function StepProgress({ step }) {
  return (
    <View style={{ gap: 8, marginBottom: 14 }}>
      <Text style={[s.hint, { fontWeight: '600' }]}>Step {step} of 4</Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4].map((n) => <View key={n} style={{ height: 6, flex: 1, borderRadius: 3, backgroundColor: n <= step ? C.acc : C.line }} />)}
      </View>
    </View>
  );
}

export const P = (p) => <Text {...p} style={[s.p, p.style]} />;
export const Hint = (p) => <Text {...p} style={[s.hint, p.style]} />;
export const Label = (p) => <Text {...p} style={[s.label, p.style]} />;
export const Err = ({ children }) => (children ? <Text accessibilityLiveRegion="polite" style={s.err}>{children}</Text> : null);

export function Button({ title, onPress, kind = 'primary', small, disabled, busy, style, accessibilityLabel, icon, textColor }) {
  const k = { primary: [s.btnPrimary, '#fff'], ghost: [s.btnGhost, C.ink], accent: [s.btnAccent, '#fff'], link: [s.btnLink, textColor || C.acc] }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!(disabled || busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed, hovered }) => [s.btn, k[0], small && s.btnSmall, kind === 'link' && { paddingHorizontal: 0 },
        hovered && (kind === 'ghost' ? { borderColor: C.ink } : { opacity: 0.88 }), (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.75 }, style]}
    >
      {busy ? <ActivityIndicator color={k[1]} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={k[1]} /> : null}
          <Text style={[s.btnText, { color: k[1] }, small && { fontSize: 15 }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

// A tappable line in a list, with an icon in front and an arrow at the end.
export function ListRow({ icon, title, onPress, danger, last }) {
  const color = danger ? C.err : C.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed, hovered }) => [s.listRow, last && { borderBottomWidth: 0 }, (hovered || pressed) && { opacity: 0.65 }]}>
      <Icon name={icon} size={20} color={color} />
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color }}>{title}</Text>
      <Icon name="next" size={18} color={C.mute} />
    </Pressable>
  );
}

// A small icon followed by a line of text.
export function IconLine({ icon, children, color = C.mute, style, textStyle }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 8 }, style]}>
      <View style={{ height: 21, justifyContent: 'center' }}><Icon name={icon} size={16} color={color} /></View>
      <Text style={[{ flex: 1, fontSize: 15, lineHeight: 21, color: C.ink }, textStyle]}>{children}</Text>
    </View>
  );
}

export const Row = ({ children, style }) => <View style={[s.row, style]}>{children}</View>;

export function Chip({ label, on, onPress, disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled: !!disabled }} onPress={onPress} disabled={disabled}
      style={({ hovered }) => [s.chip, hovered && { borderColor: C.ink }, on && s.chipOn, disabled && { opacity: 0.5 }]}>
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

// password: hides what you type, with an eye button to show it.
export function Field({ label, hint, password, ...props }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <View>
      {label ? <Label>{label}</Label> : null}
      <View>
        <TextInput
          placeholderTextColor="#7d766b"
          {...props}
          secureTextEntry={password ? !show : props.secureTextEntry}
          accessibilityLabel={props.accessibilityLabel || label}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={[s.input, focus && s.inputFocus, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, password && { paddingRight: 52 }, props.style]}
        />
        {password ? (
          <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)} style={s.clear}>
            <Icon name={show ? 'eyeOff' : 'eye'} size={20} color={C.mute} />
          </Pressable>
        ) : null}
      </View>
      {hint ? <Hint style={{ marginTop: 4 }}>{hint}</Hint> : null}
    </View>
  );
}

// A one-line search box with a button to clear it.
export function SearchField({ label, placeholder, value, onChange }) {
  return (
    <View style={{ flex: 1, minWidth: 180 }}>
      <Field accessibilityLabel={label} placeholder={placeholder} value={value} onChangeText={onChange}
        inputMode="search" enterKeyHint="search" autoCorrect={false} autoCapitalize="none" autoComplete="off" maxLength={60} style={{ paddingLeft: 42, paddingRight: value ? 48 : 12 }} />
      <View style={s.searchIcon}><Icon name="search" color={C.mute} /></View>
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={s.clear}>
          <Icon name="close" color={C.mute} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function Badge({ children, tone, icon }) {
  const [box, color] = { ok: [s.badgeOk, C.ok], warn: [s.badgeWarn, '#7a4d00'], acc: [s.badgeAcc, C.acc] }[tone] || [null, C.ink];
  return (
    <View style={[s.badge, { maxWidth: '100%', flexShrink: 1 }, box]}>
      {icon ? <Icon name={icon} size={14} color={color} /> : null}
      <Text style={[s.badgeText, { color }]}>{children}</Text>
    </View>
  );
}

export const VerifiedBadge = ({ p }) => (p.verified ? <Badge tone="ok" icon="verified">Verified at {p.company}</Badge> : <Badge tone="warn">Unverified</Badge>);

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

// The match score, as a ring that fills up to 100.
export function Score({ value, size = 64 }) {
  const r = size / 2 - 3;
  const round = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: size / 2, backgroundColor: C.bg }} accessibilityLabel={`${value} percent match`}>
      <View style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.accSoft} strokeWidth={6} />
          <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.acc} strokeWidth={6} strokeLinecap="round" strokeDasharray={`${(round * value) / 100} ${round}`} />
        </Svg>
      </View>
      <Text style={{ color: C.ink, fontWeight: '800', fontSize: size * 0.33, lineHeight: size * 0.36 }}>{value}</Text>
      <Text style={{ color: C.mute, fontSize: Math.max(11, size * 0.16), lineHeight: Math.max(13, size * 0.19) }}>match</Text>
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

export function Empty({ children, icon = 'inbox' }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Icon name={icon} size={24} color={C.acc} /></View>
      <Text style={[s.hint, { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 420 }]}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: 40, alignItems: 'center' }}><ActivityIndicator color={C.ink} size="large" /></View>;
}

// A simple dialog that works the same on phone and web. Long ones scroll, and the
// footer (for buttons) stays in view.
export function Dialog({ visible, title, children, footer, onClose }) {
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.modalBg} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.modalCard} accessibilityViewIsModal>
          {title ? <H3>{title}</H3> : null}
          <ScrollView style={{ flexGrow: 0, flexShrink: 1, margin: -4 }} contentContainerStyle={{ padding: 4 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {footer ? <Row>{footer}</Row> : null}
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
  screen: { flex: 1, backgroundColor: C.page },
  wrap: { width: '100%', maxWidth: 1120, alignSelf: 'center' },
  pad: { padding: 16, paddingTop: 20, paddingBottom: 48 },
  padWide: { paddingTop: 32, paddingHorizontal: 24 },
  center: { width: '100%', marginHorizontal: 'auto' },
  art: { flex: 1, backgroundColor: C.sun, paddingTop: 56, paddingHorizontal: 48, overflow: 'hidden' },
  artText: { fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8, color: C.ink, maxWidth: 420, marginBottom: 24 },
  h1: { fontSize: 36, fontWeight: '800', color: C.ink, lineHeight: 39, letterSpacing: -0.8, marginBottom: 12 },
  h2: { fontSize: 28, lineHeight: 33, fontWeight: '800', letterSpacing: -0.5, color: C.ink, marginBottom: 6 },
  h3: { fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.2, color: C.ink, marginTop: 14, marginBottom: 6 },
  p: { fontSize: 16, lineHeight: 24, color: C.ink },
  hint: { fontSize: 15, lineHeight: 21, color: C.mute },
  label: { fontWeight: '600', fontSize: 15, color: C.ink, marginTop: 16, marginBottom: 6 },
  err: { color: C.err, marginTop: 10, fontSize: 15 },
  btn: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 6 },
  btnPrimary: { backgroundColor: C.ink, borderColor: C.ink },
  btnGhost: { backgroundColor: C.card, borderColor: C.edge },
  btnLink: { backgroundColor: 'transparent', borderColor: 'transparent' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: 1, borderBottomColor: C.line },
  btnAccent: { backgroundColor: C.acc, borderColor: C.acc },
  btnText: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 99, borderWidth: 1.5, borderColor: C.edge, backgroundColor: C.card },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 15, color: C.ink },
  seg: { flexDirection: 'row', borderWidth: 1.5, borderColor: C.edge, borderRadius: 10, overflow: 'hidden', marginTop: 10, backgroundColor: C.card },
  segBtn: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segDivider: { borderRightWidth: 1, borderRightColor: C.edge },
  segText: { fontSize: 14, color: C.ink, textAlign: 'center' },
  input: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5, borderColor: C.edge, borderRadius: 12, backgroundColor: C.card, fontSize: 16, color: C.ink, outlineWidth: 0 },
  inputFocus: { borderColor: C.acc, boxShadow: '0 0 0 3px #fdeaf1' },
  searchIcon: { position: 'absolute', left: 14, top: 15, pointerEvents: 'none' },
  clear: { position: 'absolute', right: 2, top: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 18, marginBottom: 16, backgroundColor: C.card, boxShadow: SHADOW },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: '#f1eee8' },
  badgeOk: { backgroundColor: C.okSoft },
  badgeWarn: { backgroundColor: '#fff0cc' },
  badgeAcc: { backgroundColor: C.accSoft },
  badgeText: { fontSize: 13, lineHeight: 18, fontWeight: '600', flexShrink: 1 },
  av: { alignItems: 'center', justifyContent: 'center' },
  progress: { height: 8, backgroundColor: C.line, borderRadius: 99, overflow: 'hidden', marginTop: 4, marginBottom: 18 },
  progressFill: { height: 8, backgroundColor: C.acc },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 6 },
  barLabel: { width: 150, fontSize: 14, color: C.ink },
  barTrack: { flex: 1, height: 8, backgroundColor: C.line, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: C.ok },
  barPct: { width: 42, textAlign: 'right', fontSize: 14, color: C.mute },
  empty: { paddingVertical: 32, paddingHorizontal: 20, gap: 12, alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 18, marginBottom: 14, backgroundColor: C.card },
  emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.accSoft, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: C.bg, borderRadius: 20, padding: 24, width: '100%', maxWidth: 460, maxHeight: '100%' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  switch: { width: 48, height: 28, borderRadius: 14, backgroundColor: '#aaa294', padding: 4 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,0.25)' },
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

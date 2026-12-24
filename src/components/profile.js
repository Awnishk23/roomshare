// Cards that show a person: in your matches, on requests, and your own preview.
import { Pressable, Text, View } from 'react-native';
import { AGES, BUDGETS, HOUSING } from '../lib/engine';
import { fmtDate, flatLine } from '../data/profile';
import { Avatar, Badge, Card, IconLine, Score, VerifiedBadge, s as ui } from './ui';
import { Icon } from './icons';
import { C } from '../theme';

export const subline = (p) => `${AGES[p.age]} · ${p.role || 'Role not added'} · ${HOUSING[p.housing]}`;

// Where, how much and when, each with its icon.
export function Logistics({ p, style, color }) {
  return (
    <View style={[{ gap: 5 }, style]}>
      <IconLine icon="pin" color={color}>{p.areas.join(', ') || 'No areas yet'}</IconLine>
      <IconLine icon="wallet" color={color}>{BUDGETS[p.budget]} a month</IconLine>
      <IconLine icon="calendar" color={color}>Moving {fmtDate(p.moveIn)}</IconLine>
    </View>
  );
}

// "Has a flat: 2 BHK · room ₹14,000 a month · ..." for people offering a room.
export function FlatInfo({ p, full }) {
  if (!p.flat) return null;
  return (
    <View style={{ marginTop: 14, backgroundColor: C.soft, borderRadius: 12, padding: 12 }}>
      <IconLine icon="home" color={C.ink} textStyle={{ fontWeight: '700' }}>Has a room to share</IconLine>
      <Text style={[ui.hint, { marginTop: 2 }]}>{flatLine(p.flat)}</Text>
      {full && p.flat.note ? <Text style={[ui.hint, { marginTop: 2 }]}>{p.flat.note}</Text> : null}
    </View>
  );
}

// strong: darker small text, for coloured backgrounds.
export function PersonHeader({ p, score, size = 56, zoom, strong }) {
  return (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <Avatar p={p} size={size} zoom={zoom} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Text style={{ flexShrink: 1, fontSize: size > 60 ? 26 : 20, lineHeight: size > 60 ? 32 : 25, fontWeight: '700', letterSpacing: -0.3, color: C.ink }}>{p.name || 'Your name'}</Text>
        <VerifiedBadge p={p} />
        <Text style={[ui.hint, strong && { color: C.ink }]}>{subline(p)}</Text>
      </View>
      {score != null ? <Score value={score} /> : null}
    </View>
  );
}

// Short notes in coloured pills, or one under the other with list.
function Notes({ items, icon, color, soft, list }) {
  if (!items?.length) return null;
  if (list) return <View style={{ marginTop: 8, gap: 6 }}>{items.map((t) => <IconLine key={t} icon={icon} color={color} textStyle={{ fontSize: 16 }}>{t}</IconLine>)}</View>;
  return (
    <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: soft }}>
          <Icon name={icon} size={15} color={color} />
          <Text style={{ color: C.ink, fontSize: 14, lineHeight: 19, fontWeight: '500', flexShrink: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
export const Reasons = (p) => <Notes {...p} icon="check" color={C.ok} soft={C.okSoft} />;
// Big differences that lowered the score, such as "Different price range".
export const Stretches = (p) => <Notes {...p} icon="alert" color={C.acc} soft={C.accSoft} />;

export function Interests({ p }) {
  if (!p.interests?.length) return null;
  return <View style={[ui.chips, { marginTop: 10 }]}>{p.interests.map((i) => <Badge key={i}>{i}</Badge>)}</View>;
}

export function ProfileCard({ p }) {
  return (
    <Card>
      <PersonHeader p={p} />
      <Logistics p={p} style={{ marginTop: 14 }} />
      <FlatInfo p={p} full />
      {p.bio ? <Text style={[ui.p, { marginTop: 14 }]}>{p.bio}</Text> : null}
      <Interests p={p} />
    </Card>
  );
}

export function MatchCard({ item, status, onOpen, actions, style }) {
  const { profile: p, match: m } = item;
  return (
    <Card style={style}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${m.score} percent match. View profile`} onPress={onOpen}
        style={({ hovered, pressed }) => [{ flexGrow: 1, borderRadius: 14, padding: 8, margin: -8 }, (hovered || pressed) && { backgroundColor: C.soft }]}>
        <PersonHeader p={p} score={m.score} />
        <View style={{ marginTop: 6 }}><Reasons items={m.reasons} /></View>
        <Stretches items={m.stretch} />
        <Logistics p={p} style={{ marginTop: 14 }} />
        <FlatInfo p={p} />
      </Pressable>
      <View style={[ui.row, { marginTop: 16 }]}>
        {actions}
        {status ? <View><Badge>{status}</Badge></View> : null}
      </View>
    </Card>
  );
}

export const STATUS_TEXT = { sent: 'Request sent', accepted: 'Connected', incoming: 'Wants to connect', declined: 'Not this time' };

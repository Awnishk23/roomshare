// Cards that show a person: in your matches, on requests, and your own preview.
import { Pressable, Text, View } from 'react-native';
import { AGES, BUDGETS, HOUSING } from '../lib/engine';
import { fmtDate, flatLine } from '../data/profile';
import { Avatar, Badge, Card, Score, VerifiedBadge, s as ui } from './ui';
import { C } from '../theme';

export const subline = (p) => `${AGES[p.age]} · ${p.role || 'Role not added'} · ${HOUSING[p.housing]}`;
export const logistics = (p) => `${p.areas.join(', ') || 'No areas yet'} · ${BUDGETS[p.budget]} · moving ${fmtDate(p.moveIn)}`;

// "Has a flat: 2 BHK · room ₹14,000 a month · ..." for people offering a room.
export function FlatInfo({ p, full }) {
  if (!p.flat) return null;
  return (
    <View style={{ marginTop: 8, backgroundColor: C.soft, borderRadius: 10, padding: 10 }}>
      <Text style={{ color: C.ink, fontWeight: '700', fontSize: 14 }}>🏠 Has a room to share</Text>
      <Text style={[ui.hint, { marginTop: 2 }]}>{flatLine(p.flat)}</Text>
      {full && p.flat.note ? <Text style={[ui.hint, { marginTop: 2 }]}>{p.flat.note}</Text> : null}
    </View>
  );
}

export function PersonHeader({ p, score, size = 48, zoom }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <Avatar p={p} size={size} zoom={zoom} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontSize: size > 50 ? 22 : 18, fontWeight: '700', color: C.ink }}>{p.name || 'Your name'}</Text>
        <VerifiedBadge p={p} />
        <Text style={ui.hint}>{subline(p)}</Text>
      </View>
      {score != null ? <Score value={score} /> : null}
    </View>
  );
}

export function Reasons({ items }) {
  return (
    <View style={{ marginTop: 10, gap: 4 }}>
      {items.map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ color: C.ok, fontWeight: '800' }}>✓</Text>
          <Text style={{ color: C.ink, fontSize: 15, flex: 1 }}>{r}</Text>
        </View>
      ))}
    </View>
  );
}

// Big differences that lowered the score, such as "Different price range".
export function Stretches({ items }) {
  if (!items?.length) return null;
  return (
    <View style={{ marginTop: 6, gap: 4 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ color: C.acc, fontWeight: '800' }}>!</Text>
          <Text style={{ color: C.ink, fontSize: 15, flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export function Interests({ p }) {
  if (!p.interests?.length) return null;
  return <View style={[ui.chips, { marginTop: 10 }]}>{p.interests.map((i) => <Badge key={i}>{i}</Badge>)}</View>;
}

export function ProfileCard({ p }) {
  return (
    <Card>
      <PersonHeader p={p} />
      <Text style={[ui.hint, { marginTop: 10 }]}>{logistics(p)}</Text>
      <FlatInfo p={p} full />
      {p.bio ? <Text style={[ui.p, { marginTop: 8 }]}>{p.bio}</Text> : null}
      <Interests p={p} />
    </Card>
  );
}

export function MatchCard({ item, status, onOpen, actions }) {
  const { profile: p, match: m } = item;
  return (
    <Card>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${m.score} percent match. View profile`} onPress={onOpen}>
        <PersonHeader p={p} score={m.score} />
        <Reasons items={m.reasons} />
        <Stretches items={m.stretch} />
        <Text style={[ui.hint, { marginTop: 8 }]}>{logistics(p)}</Text>
        <FlatInfo p={p} />
      </Pressable>
      <View style={ui.row}>
        {actions}
        {status ? <Badge>{status}</Badge> : null}
      </View>
    </Card>
  );
}

export const STATUS_TEXT = { sent: 'Request sent', accepted: 'Connected', incoming: 'Wants to connect', declined: 'Not this time' };

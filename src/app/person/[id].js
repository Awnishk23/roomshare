// Match detail: full profile, why you match, and answers side by side.
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Hint, Button, Badge, Card, IconLine, Err, Loading, P, SectionHeading, s as ui } from '../../components/ui';
import { Icon } from '../../components/icons';
import { PersonHeader, Reasons, Stretches, Interests, FlatInfo, Logistics, STATUS_TEXT } from '../../components/profile';
import { useSafety } from '../../components/safety';
import { SaveButton, useSaved } from '../../components/save';
import { QUESTIONS, FACTORS, qsim } from '../../lib/engine';
import { api } from '../../data';
import { useApp } from '../../state';
import { C, useWide } from '../../theme';

const FACTOR_ICONS = { food: 'food', clean: 'sparkles', rhythm: 'moon', habits: 'noSmoking', location: 'pin', social: 'users', budget: 'wallet', background: 'home' };

export default function Person() {
  const { id } = useLocalSearchParams();
  const { me } = useApp();
  const [item, setItem] = useState(null);
  const [conn, setConn] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const wide = useWide();

  const load = useCallback(async () => {
    try {
      const [p, cs] = await Promise.all([api.getPerson(id), api.getConnections()]);
      if (!p) return setGone(true);
      setItem(p);
      setConn(cs.find((c) => c.other.id === id) || null);
    } catch (e) { setError(e.message); }
  }, [id]);
  useFocusEffect(useCallback(() => { load(); return api.subscribeConnections(load); }, [load]));

  const { saved, toggle } = useSaved(setError);
  const safety = useSafety(item?.profile, { onBlocked: () => router.back() });

  if (gone) return <Screen><P>This profile is no longer available.</P></Screen>;
  if (!item || !me) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;
  const { profile: p, match: m } = item;

  async function act(fn) {
    setBusy(true); setError('');
    try { await fn(); await load(); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  return (
    <Screen width={1120}>
      <Stack.Screen options={{ title: p.name }} />
      <View style={{ backgroundColor: C.sun, borderRadius: 24, padding: wide ? 28 : 18, marginBottom: 22, boxShadow: '0 8px 24px rgba(29,27,25,0.10)' }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.acc, marginBottom: 18 }} />
        <PersonHeader p={p} score={m.score} size={76} zoom strong />
        {p.bio ? <P style={{ marginTop: 14 }}>{p.bio}</P> : null}
        <Interests p={p} />
        <View style={[{ marginTop: 16, gap: 5 }, wide && { flexDirection: 'row', gap: 24 }]}>
          <Logistics p={p} color={C.ink} style={wide && { flex: 1 }} />
          <IconLine icon="user" color={C.ink} style={wide && { flex: 1 }}>From {p.hometown}, speaks {p.langs.join(', ')}</IconLine>
        </View>
        <FlatInfo p={p} full />
        <View style={[ui.row, { marginTop: 18 }]}>
            {!conn ? <Button kind="accent" icon="send" title="Interested" style={wide ? { minWidth: 260 } : { flexGrow: 1 }} busy={busy} onPress={() => act(() => api.sendInterest(p.id))} /> : <View><Badge>{STATUS_TEXT[conn.status]}</Badge></View>}
            {conn?.status === 'incoming' ? <>
              <Button small kind="accent" title="Accept" busy={busy} onPress={() => act(() => api.respond(conn.id, true))} />
              <Button small kind="ghost" title="Decline" disabled={busy} onPress={() => act(() => api.respond(conn.id, false))} />
            </> : null}
            {conn?.status === 'accepted' ? <Button small icon="chat" title="Open chat" onPress={() => router.push(`/chat/${conn.id}`)} /> : null}
          </View>
          <View style={[ui.row, { marginTop: 10 }]}>
            <SaveButton name={p.name} on={saved.includes(p.id)} onPress={() => toggle(p.id)} />
            {safety.buttons}
          </View>
          <Err>{error}</Err>
        </View>

      <View style={wide && { flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}>
        <Card style={wide && { flex: 1, minWidth: 0 }}>
            <SectionHeading title="Why you match" icon="users" style={{ marginTop: 0 }} />
            <Reasons items={m.reasons} list />
            <Stretches items={m.stretch} list />
            {m.differ.length ? <Hint style={{ marginTop: 10 }}>Where you differ: {m.differ.join(', ').toLowerCase()}</Hint> : null}
            <View style={{ marginTop: 14 }}>{FACTORS.map((x) => (
              <View key={x.f} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 6 }}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: C.accSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={FACTOR_ICONS[x.f]} size={19} color={C.acc} /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={{ flexShrink: 1, fontSize: 14, fontWeight: '600', color: C.ink }}>{x.label}</Text><Text style={{ fontSize: 13, color: C.mute }}>{Math.round(m.sims[x.f] * x.w)} of {x.w} points</Text></View>
                  <View style={{ height: 7, borderRadius: 4, backgroundColor: C.accSoft }}><View style={{ height: 7, borderRadius: 4, width: `${Math.round(m.sims[x.f] * 100)}%`, backgroundColor: C.acc }} /></View>
                </View>
              </View>
            ))}</View>
            <Hint style={{ marginTop: 10 }}>Points are rounded. The final score can differ from their total: topics either of you marked "Don't care" count for less, and a big gap in price range or smoking lowers it further.</Hint>
          </Card>
          <Card style={wide && { flex: 1.3, minWidth: 0 }}>
            <SectionHeading title="Answers side by side" icon="answers" style={{ marginTop: 0 }} />
            {QUESTIONS.map((q, i) => {
              const sim = qsim(q.k, me, p);
              const same = me.a[q.k] === p.a[q.k];
              const tag = sim === 1 ? (same ? 'Same' : 'Fits') : sim < 0.5 ? 'Differs' : 'Close';
              return (
                <View key={q.k} style={{ paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Text style={{ fontWeight: '700', fontSize: 16, color: C.ink, flex: 1, minWidth: 0 }}>{q.t}</Text>
                    <Badge tone={tag === 'Differs' ? 'acc' : tag === 'Close' ? undefined : 'ok'}>{tag}</Badge>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Text style={[ui.hint, { flex: 1, minWidth: 0 }]}>You: {q.o[me.a[q.k]]}</Text>
                    <Text style={[ui.hint, { flex: 1, minWidth: 0 }]}>{p.name}: {q.o[p.a[q.k]]}{p.imp?.[q.k] === 2 ? ' (dealbreaker for them)' : ''}</Text>
                  </View>
                </View>
              );
            })}
          </Card>
      </View>
      {safety.dialogs}
    </Screen>
  );
}

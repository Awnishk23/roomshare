// Match detail: full profile, why you match, and answers side by side.
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, H3, Hint, Button, Badge, Bar, Card, IconLine, Err, Loading, P, s as ui } from '../../components/ui';
import { PersonHeader, Reasons, Stretches, Interests, FlatInfo, Logistics, STATUS_TEXT } from '../../components/profile';
import { useSafety } from '../../components/safety';
import { QUESTIONS, FACTORS, qsim } from '../../lib/engine';
import { api } from '../../data';
import { useApp } from '../../state';
import { C, useWide } from '../../theme';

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
      <View style={wide && { flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
        <Card style={wide && { width: 400 }}>
          <PersonHeader p={p} score={m.score} size={76} zoom />
          {p.bio ? <P style={{ marginTop: 14 }}>{p.bio}</P> : null}
          <Interests p={p} />
          <Logistics p={p} style={{ marginTop: 16 }} />
          <IconLine icon="user" style={{ marginTop: 5 }}>From {p.hometown}, speaks {p.langs.join(', ')}</IconLine>
          <FlatInfo p={p} full />
          <View style={[ui.row, { marginTop: 18 }]}>
            {!conn ? <Button kind="accent" icon="heart" title="Interested" style={{ flexGrow: 1 }} busy={busy} onPress={() => act(() => api.sendInterest(p.id))} /> : <View><Badge>{STATUS_TEXT[conn.status]}</Badge></View>}
            {conn?.status === 'incoming' ? <>
              <Button small kind="accent" title="Accept" busy={busy} onPress={() => act(() => api.respond(conn.id, true))} />
              <Button small kind="ghost" title="Decline" disabled={busy} onPress={() => act(() => api.respond(conn.id, false))} />
            </> : null}
            {conn?.status === 'accepted' ? <Button small icon="chat" title="Open chat" onPress={() => router.push(`/chat/${conn.id}`)} /> : null}
          </View>
          <View style={[ui.row, { marginTop: 10 }]}>{safety.buttons}</View>
          <Err>{error}</Err>
        </Card>

        <View style={wide && { flex: 1 }}>
          <Card>
            <H3 style={{ marginTop: 0 }}>Why you match</H3>
            <Reasons items={m.reasons} list />
            <Stretches items={m.stretch} list />
            {m.differ.length ? <Hint style={{ marginTop: 10 }}>Where you differ: {m.differ.join(', ').toLowerCase()}</Hint> : null}
            <View style={{ marginTop: 14 }}>{FACTORS.map((x) => <Bar key={x.f} label={x.label} value={m.sims[x.f]} />)}</View>
          </Card>
          <Card>
            <H3 style={{ marginTop: 0 }}>Answers side by side</H3>
            {QUESTIONS.map((q, i) => {
              const sim = qsim(q.k, me, p);
              const same = me.a[q.k] === p.a[q.k];
              const tag = sim === 1 ? (same ? 'Same' : 'Fits') : sim < 0.5 ? 'Differs' : 'Close';
              return (
                <View key={q.k} style={{ paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Text style={{ fontWeight: '700', fontSize: 16, color: C.ink, flex: 1 }}>{q.t}</Text>
                    <Badge tone={tag === 'Differs' ? 'acc' : tag === 'Close' ? undefined : 'ok'}>{tag}</Badge>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <Text style={[ui.hint, { flex: 1 }]}>You: {q.o[me.a[q.k]]}</Text>
                    <Text style={[ui.hint, { flex: 1 }]}>{p.name}: {q.o[p.a[q.k]]}{p.imp?.[q.k] === 2 ? ' (dealbreaker for them)' : ''}</Text>
                  </View>
                </View>
              );
            })}
          </Card>
        </View>
      </View>
      {safety.dialogs}
    </Screen>
  );
}

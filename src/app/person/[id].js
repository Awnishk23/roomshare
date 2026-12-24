// Match detail: full profile, why you match, and answers side by side.
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, H3, Hint, Button, Badge, Bar, Err, Loading, P, s as ui } from '../../components/ui';
import { PersonHeader, Reasons, Stretches, Interests, FlatInfo, logistics, STATUS_TEXT } from '../../components/profile';
import { useSafety } from '../../components/safety';
import { QUESTIONS, FACTORS, qsim } from '../../lib/engine';
import { api } from '../../data';
import { useApp } from '../../state';
import { C } from '../../theme';

export default function Person() {
  const { id } = useLocalSearchParams();
  const { me } = useApp();
  const [item, setItem] = useState(null);
  const [conn, setConn] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);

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
    <Screen>
      <Stack.Screen options={{ title: p.name }} />
      <PersonHeader p={p} score={m.score} size={72} zoom />
      <Hint style={{ marginTop: 10 }}>From {p.hometown} · speaks {p.langs.join(', ')}</Hint>
      {p.bio ? <P style={{ marginTop: 10 }}>{p.bio}</P> : null}
      <Interests p={p} />
      <Hint style={{ marginTop: 10 }}>{logistics(p)}</Hint>
      <FlatInfo p={p} full />

      <View style={ui.row}>
        {!conn ? <Button kind="accent" title="Interested" busy={busy} onPress={() => act(() => api.sendInterest(p.id))} /> : <Badge>{STATUS_TEXT[conn.status]}</Badge>}
        {conn?.status === 'incoming' ? <>
          <Button small kind="accent" title="Accept" busy={busy} onPress={() => act(() => api.respond(conn.id, true))} />
          <Button small kind="ghost" title="Decline" disabled={busy} onPress={() => act(() => api.respond(conn.id, false))} />
        </> : null}
        {conn?.status === 'accepted' ? <Button small title="Open chat" onPress={() => router.push(`/chat/${conn.id}`)} /> : null}
        {safety.buttons}
      </View>
      <Err>{error}</Err>

      <H3 style={{ marginTop: 22 }}>Why you match</H3>
      <Reasons items={m.reasons} />
      <Stretches items={m.stretch} />
      {m.differ.length ? <Hint style={{ marginTop: 8 }}>Where you differ: {m.differ.join(', ').toLowerCase()}</Hint> : null}
      <View style={{ marginTop: 14 }}>{FACTORS.map((x) => <Bar key={x.f} label={x.label} value={m.sims[x.f]} />)}</View>

      <H3 style={{ marginTop: 22 }}>Answers side by side</H3>
      {QUESTIONS.map((q) => {
        const sim = qsim(q.k, me, p);
        const same = me.a[q.k] === p.a[q.k];
        const tag = sim === 1 ? (same ? 'Same' : 'Fits') : sim < 0.5 ? 'Differs' : 'Close';
        return (
          <View key={q.k} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ fontWeight: '700', color: C.ink, flex: 1 }}>{q.t}</Text>
              <Text style={{ fontWeight: '700', color: tag === 'Differs' ? C.acc : tag === 'Close' ? C.mute : C.ok }}>{tag}</Text>
            </View>
            <Text style={ui.hint}>You: {q.o[me.a[q.k]]}</Text>
            <Text style={ui.hint}>{p.name}: {q.o[p.a[q.k]]}{p.imp?.[q.k] === 2 ? ' (dealbreaker for them)' : ''}</Text>
          </View>
        );
      })}
      {safety.dialogs}
    </Screen>
  );
}

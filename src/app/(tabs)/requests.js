// Requests tab: people who want to connect with you, and requests you sent.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Button, Badge, Card, Empty, Err, Loading, PageHeading, SectionHeading, s as ui } from '../../components/ui';
import { PersonHeader } from '../../components/profile';
import { api } from '../../data';
import { C, useWide } from '../../theme';

export default function Requests() {
  const [conns, setConns] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const wide = useWide();

  const load = useCallback(async () => {
    try { setConns(await api.getConnections()); setError(''); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); return api.subscribeConnections(load); }, [load]));

  async function respond(c, accept) {
    setBusy(c.id);
    try {
      await api.respond(c.id, accept);
      await load();
      if (accept) router.push(`/chat/${c.id}`);
    } catch (e) { setError(e.message); }
    finally { setBusy(null); }
  }

  if (!conns) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;
  const incoming = conns.filter((c) => c.status === 'incoming');
  const sent = conns.filter((c) => c.status === 'sent' || c.status === 'declined');

  const row = (c, isIncoming) => (
    <Card key={c.id}>
      <PersonHeader p={c.other} score={c.match.score} />
      {c.match.reasons[0] ? <Text style={[ui.hint, { marginTop: 8 }]}>{c.match.reasons.join(' · ')}</Text> : null}
      <View style={ui.row}>
        <Button small kind="ghost" title="View" onPress={() => router.push(`/person/${c.other.id}`)} accessibilityLabel={`View ${c.other.name}`} />
        {isIncoming ? <>
          <Button small kind="accent" icon="check" title="Accept" busy={busy === c.id} onPress={() => respond(c, true)} accessibilityLabel={`Accept ${c.other.name}`} />
          <Button small kind="ghost" title="Decline" disabled={busy === c.id} onPress={() => respond(c, false)} accessibilityLabel={`Decline ${c.other.name}`} />
        </> : <View><Badge>{c.status === 'sent' ? 'Waiting for them' : 'Not this time'}</Badge></View>}
      </View>
    </Card>
  );

  const side = wide && { flex: 1 };
  return (
    <Screen width={1120}>
      <PageHeading title="Requests" icon="heart" color={C.accSoft} intro="Chat opens only when you both say Interested, so no one gets spam." />
      <Err>{error}</Err>
      <View style={wide && { flexDirection: 'row', gap: 24 }}>
        <View style={[side, wide && { padding: 20, borderRadius: 22, backgroundColor: C.bg }]}>
          <SectionHeading title="Incoming" icon="users" style={{ marginTop: 0 }} />
          {incoming.length ? incoming.map((c) => row(c, true)) : <Empty>No incoming requests right now.</Empty>}
        </View>
        <View style={[side, wide && { padding: 20, borderRadius: 22, backgroundColor: C.soft }]}>
          <SectionHeading title="Sent" icon="send" style={{ marginTop: 0 }} />
          {sent.length ? sent.map((c) => row(c, false)) : <Empty icon="heart">Tap Interested on a match to send a request.</Empty>}
        </View>
      </View>
    </Screen>
  );
}

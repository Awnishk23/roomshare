// Blocked people: everyone you blocked, with a way to unblock them.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Avatar, Button, Empty, Err, Loading, Card, PageHeading } from '../components/ui';
import { api } from '../data';
import { C } from '../theme';

export default function Blocked() {
  const [people, setPeople] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    api.getBlocked().then(setPeople).catch((e) => setError(e.message));
  }, []));

  async function unblock(p) {
    setBusyId(p.id); setError(''); setNote('');
    try {
      await api.unblock(p.id);
      setPeople((list) => list.filter((x) => x.id !== p.id));
      setNote(`${p.name} is unblocked.`);
    } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  }

  return (
    <Screen width={760}>
      <PageHeading title="Blocked people" icon="ban" color={C.accSoft} intro="People you block can't see you or message you. If you unblock someone, you can see each other again and any chat you had comes back." />
      <Err>{error}</Err>
      {note ? <Text accessibilityLiveRegion="polite" style={{ color: C.ok, fontSize: 15, marginVertical: 8 }}>{note}</Text> : null}
      <Card style={{ paddingVertical: 8 }}>
        {!people ? (error ? null : <Loading />) : people.length ? people.map((p, i) => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Avatar p={p} size={44} />
            <Text style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: '700', color: C.ink }}>{p.name}</Text>
            <Button small kind="ghost" title="Unblock" busy={busyId === p.id} disabled={!!busyId} onPress={() => unblock(p)} accessibilityLabel={`Unblock ${p.name}`} />
          </View>
        )) : <Empty>You haven't blocked anyone.</Empty>}
      </Card>
    </Screen>
  );
}

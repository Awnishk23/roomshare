// "Did you move in together?" The main success signal from the launch plan.
import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Screen, Button, Err, Loading, Card, PageHeading, s as ui } from '../../components/ui';
import { C } from '../../theme';
import { api } from '../../data';

export default function MoveIn() {
  const { id } = useLocalSearchParams();
  const [conn, setConn] = useState(null);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    api.getConnections().then((cs) => setConn(cs.find((c) => c.id === String(id)) || null)).catch((e) => setError(e.message));
  }, [id]));

  async function answer(moved) {
    setBusy(true); setError('');
    try { await api.setMovedIn(id, moved); setDone(moved); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (!conn) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;
  if (done != null) {
    return (
      <Screen width={560}>
        <PageHeading title={done ? 'Congratulations on the new home!' : 'Thanks for letting us know'} icon="home" color={C.sun} intro={done ? 'We hope it works out brilliantly. Tell a friend who is moving to Bengaluru.' : 'Your matches are still there whenever you want to keep looking.'} />
        <Card><View style={[ui.row, { marginTop: 0 }]}>
          <Button title="Done" onPress={() => router.back()} />
        </View></Card>
      </Screen>
    );
  }
  return (
    <Screen width={560}>
      <PageHeading title={`Did you move in with ${conn.other.name}?`} icon="home" color={C.sun} intro="This is how we learn which matches really work. Only our team sees your answer." />
      <Card>
        <Err>{error}</Err>
        <View style={[ui.row, { marginTop: 0 }]}>
          <Button kind="accent" title="Yes, we moved in" busy={busy} onPress={() => answer(true)} />
          <Button kind="ghost" title="No" disabled={busy} onPress={() => answer(false)} />
        </View>
      </Card>
    </Screen>
  );
}

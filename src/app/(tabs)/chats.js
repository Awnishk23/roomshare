// Chats tab: everyone you have connected with.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Screen, H2, Badge, Card, Empty, Err, Loading, Button, Avatar, s as ui } from '../../components/ui';
import { api } from '../../data';
import { C } from '../../theme';
import { moveInDue } from '../../lib/movein';
import { InviteButton } from '../../components/invite';


export default function Chats() {
  const [conns, setConns] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setConns((await api.getConnections()).filter((c) => c.status === 'accepted')); setError(''); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); return api.subscribeConnections(load); }, [load]));

  if (!conns) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;
  const due = conns.filter(moveInDue);

  return (
    <Screen>
      <H2>Chats</H2>
      <Err>{error}</Err>
      <View style={{ height: 10 }} />
      {due.map((c) => (
        <Card key={'due' + c.id} style={{ backgroundColor: C.soft }}>
          <Text style={{ fontWeight: '700', color: C.ink, fontSize: 16 }}>Did you move in with {c.other.name}?</Text>
          <View style={ui.row}><Button small title="Answer" onPress={() => router.push(`/move-in/${c.id}`)} /></View>
        </Card>
      ))}
      {conns.length ? <Card style={{ padding: 0, overflow: 'hidden' }}>{conns.map((c, i) => (
        <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Chat with ${c.other.name}${c.unread ? ', new message' : ''}`} onPress={() => router.push(`/chat/${c.id}`)}
          style={({ hovered, pressed }) => [{ padding: 16 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }, (hovered || pressed) && { backgroundColor: C.page }]}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar p={c.other} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink }}>{c.other.name}</Text>
                <Text style={[ui.hint, c.unread && { color: C.ink, fontWeight: '700' }]} numberOfLines={1}>{c.lastMessage || 'Say hello'}</Text>
              </View>
              {c.unread ? <View accessibilityLabel="New message" style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.acc }} /> : null}
              {c.movedIn === true ? <Badge tone="ok">Moved in</Badge> : null}
            </View>
        </Pressable>
      ))}</Card> : (
        <>
          <Empty icon="chat">No chats yet. Once someone accepts your request, the chat shows up here.</Empty>
          <View style={[ui.row, { justifyContent: 'center' }]}><InviteButton /></View>
        </>
      )}
    </Screen>
  );
}

// Chats tab: everyone you have connected with.
import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Screen, Badge, Card, Empty, Err, Loading, Button, Avatar, PageHeading, s as ui } from '../../components/ui';
import { api } from '../../data';
import { Icon } from '../../components/icons';
import { C, useWide } from '../../theme';
import { moveInDue } from '../../lib/movein';
import { InviteButton } from '../../components/invite';


export default function Chats() {
  const [conns, setConns] = useState(null);
  const [error, setError] = useState('');
  const wide = useWide();
  const load = useCallback(async () => {
    try { setConns((await api.getConnections()).filter((c) => c.status === 'accepted')); setError(''); } catch (e) { setError(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { load(); return api.subscribeConnections(load); }, [load]));

  if (!conns) return <Screen>{error ? <Err>{error}</Err> : <Loading />}</Screen>;
  const due = conns.filter(moveInDue);

  return (
    <Screen width={1120}>
      <PageHeading title="Chats" icon="chat" color={C.sun} />
      <Err>{error}</Err>
      <View style={wide && due.length ? { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 24 } : null}>
      {due.length ? <View style={wide && { width: 360 }}>{due.map((c) => (
        <Card key={'due' + c.id} style={{ backgroundColor: C.soft, flexDirection: 'row', gap: 14 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Icon name="home" size={21} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontWeight: '700', color: C.ink, fontSize: 17, lineHeight: 23 }}>Did you move in with {c.other.name}?</Text>
            <View style={[ui.row, { marginTop: 10 }]}><Button small title="Answer" onPress={() => router.push(`/move-in/${c.id}`)} /></View>
          </View>
        </Card>
      ))}</View> : null}
      <View style={wide && { flex: 1, minWidth: 0 }}>
      {conns.length ? <Card style={{ padding: 0, overflow: 'hidden' }}>{conns.map((c, i) => (
        <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Chat with ${c.other.name}${c.unread ? ', new message' : ''}`} onPress={() => router.push(`/chat/${c.id}`)}
          style={({ hovered, pressed }) => [{ padding: 18 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }, (hovered || pressed) && { backgroundColor: C.accSoft }]}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar p={c.other} size={52} />
              <View style={{ flex: 1, minWidth: 0 }}>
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
      </View>
      </View>
    </Screen>
  );
}

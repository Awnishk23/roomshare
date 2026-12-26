// One-to-one chat. Opens only after both people said Interested.
import { useCallback, useEffect, useRef, useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Button, Err, Loading, Card, s as ui } from '../../components/ui';
import { PersonHeader } from '../../components/profile';
import { Icon } from '../../components/icons';
import { useSafety } from '../../components/safety';
import { useRentSplit } from '../../components/rentsplit';
import { useHouseRules } from '../../components/houserules';
import { useMeeting } from '../../components/meeting';
import { api, IS_DEMO } from '../../data';
import { useApp } from '../../state';
import { moveInDue } from '../../lib/movein';
import { C, useWide } from '../../theme';

export default function Chat() {
  const { id } = useLocalSearchParams();
  const { me } = useApp();
  const wide = useWide();
  const [conn, setConn] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [showTools, setShowTools] = useState(false); // the row above the message box on phones
  const list = useRef(null);
  // Keep the newest message in view. Asks the scroll view, because the list itself
  // does not know the height of a message that was only just added.
  const toEnd = () => list.current?.getScrollResponder()?.scrollToEnd({ animated: false });
  // Blocking and the live update it causes both close the chat; only go back once.
  const left = useRef(false);
  const leave = useCallback(() => { if (!left.current) { left.current = true; router.back(); } }, []);

  const loadConn = useCallback(async () => {
    const cs = await api.getConnections();
    const c = cs.find((x) => x.id === String(id) && x.status === 'accepted');
    if (!c) { leave(); return; }
    setConn(c);
  }, [id, leave]);

  useEffect(() => {
    let live = true;
    loadConn().catch((e) => setError(e.message));
    api.getMessages(id).then((m) => live && setMsgs(m)).catch((e) => setError(e.message));
    const stopMsgs = api.subscribeMessages(id, (m) => setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m])));
    const stopConns = api.subscribeConnections(() => loadConn().catch(() => {}));
    return () => { live = false; stopMsgs(); stopConns(); };
  }, [id, loadConn]);

  // Mark the chat as read when it opens and whenever a message arrives while it is open.
  const lastId = msgs.length ? msgs[msgs.length - 1].id : '';
  const open = !!conn;
  useEffect(() => { if (open) api.markRead(id).catch(() => {}); }, [id, lastId, open]);

  const safety = useSafety(conn?.other, { onBlocked: leave });
  const post = (text) => { setError(''); setShowTools(false); return api.sendMessage(id, text).catch((e) => setError(e.message)); };
  const rentSplit = useRentSplit(post);
  const houseRules = useHouseRules(post);
  const meeting = useMeeting(conn?.other.name, post);

  async function send() {
    const t = draft.trim();
    if (!t) return;
    setDraft(''); setError('');
    try { await api.sendMessage(id, t); } catch (e) { setError(e.message); setDraft(t); }
  }
  async function share() {
    setSharing(true);
    try { await api.shareNumber(id); } catch (e) { setError(e.message); } finally { setSharing(false); }
  }

  if (!conn) return <View style={{ padding: 16 }}>{error ? <Err>{error}</Err> : <Loading />}</View>;
  const shared = msgs.some((m) => m.mine && m.body.startsWith('My number is'));

  const renderMessage = ({ item: m }) => (
    <View style={[{ maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 }, m.system ? { alignSelf: 'center', backgroundColor: 'transparent' } : m.mine ? { alignSelf: 'flex-end', backgroundColor: C.acc, borderBottomRightRadius: 5 } : { alignSelf: 'flex-start', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderBottomLeftRadius: 5 }]}>
      <Text style={[{ fontSize: 16, lineHeight: 22 }, m.system ? { color: C.mute, fontSize: 13, textAlign: 'center' } : { color: m.mine ? '#fff' : C.ink }]}>{m.body}</Text>
    </View>
  );

  const tools = <>{meeting.button}{houseRules.button}{rentSplit.button}</>;
  const header = (
    <View>
      <View style={[ui.row, { marginTop: 0 }]}>
        {me?.hasPhone === false ? null : <Button small kind="ghost" icon="phone" title={shared ? 'Number shared' : 'Share my number'} disabled={shared} busy={sharing} onPress={share} />}
        <Button small kind="ghost" icon="user" title="Profile" onPress={() => router.push(`/person/${conn.other.id}`)} />
        {wide ? tools : null}
        {safety.buttons}
      </View>
      <Card style={{ backgroundColor: C.soft, marginTop: 14, flexDirection: 'row', gap: 12 }}>
        <Icon name="shield" size={22} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={ui.p}><Text style={{ fontWeight: '700' }}>Before you meet: </Text>video call first, meet in a public place, and never pay a deposit before seeing the flat.</Text>
          <Button small kind="link" title="Open the moving checklist" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/checklist')} />
        </View>
      </Card>
      {moveInDue(conn) ? (
        <Card>
          <Text style={{ fontWeight: '700', fontSize: 16, color: C.ink }}>Did you move in together?</Text>
          <Text style={ui.hint}>{IS_DEMO ? 'The real app asks this 14 days after you connect. ' : ''}Your answer helps us improve matching.</Text>
          <View style={ui.row}><Button small title="Answer" onPress={() => router.push(`/move-in/${conn.id}`)} /></View>
        </Card>
      ) : null}
      {IS_DEMO ? <Text style={[ui.hint, { marginBottom: 8 }]}>Replies in this demo are scripted.</Text> : null}
    </View>
  );

  const messageBox = (
    <>
      <TextInput
        value={draft}
        onChangeText={(t) => setDraft(t.slice(0, 2000))}
        placeholder={`Message ${conn.other.name}`}
        placeholderTextColor="#9a948a"
        accessibilityLabel="Message"
        onSubmitEditing={send}
        submitBehavior="submit"
        returnKeyType="send"
        style={[ui.input, { flex: 1, minWidth: 0 }]}
      />
      <Button kind="accent" icon="send" title="Send" onPress={send} disabled={!draft.trim()} />
    </>
  );

  return (
    <SafeAreaView style={ui.screen} edges={['bottom']}>
      <Stack.Screen options={{
        title: conn.other.name,
        headerTitle: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Avatar p={conn.other} size={34} />
            <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: '700', color: C.ink, flexShrink: 1 }}>{conn.other.name}</Text>
          </View>
        ),
      }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {wide ? (
          <View style={{ flex: 1, width: '100%', maxWidth: 1168, alignSelf: 'center', flexDirection: 'row', gap: 24, paddingHorizontal: 24, paddingVertical: 20, minHeight: 0 }}>
            <ScrollView style={{ width: 360, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: 14, paddingBottom: 16 }}>
              <Card style={{ marginBottom: 0 }}><PersonHeader p={conn.other} size={52} /></Card>
              {header}
            </ScrollView>
            <View style={{ flex: 1, minWidth: 0, minHeight: 0, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 22, overflow: 'hidden', boxShadow: '0 6px 20px rgba(29,27,25,0.06)' }}>
              <FlatList
                ref={list}
                style={{ flex: 1, minHeight: 0 }}
                data={msgs}
                keyExtractor={(m) => m.id}
                contentContainerStyle={{ padding: 20, gap: 8, flexGrow: 1 }}
                onContentSizeChange={toEnd}
                onLayout={toEnd}
                renderItem={renderMessage}
              />
              <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16 }}>
                <Err>{error}</Err>
                <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 12 }}>
                  {messageBox}
                </View>
              </View>
            </View>
          </View>
        ) : (
          <>
            <FlatList
              ref={list}
              style={{ flex: 1 }}
              data={msgs}
              keyExtractor={(m) => m.id}
              ListHeaderComponent={header}
              contentContainerStyle={[ui.center, { maxWidth: 760, padding: 16, gap: 8 }]}
              onContentSizeChange={toEnd}
              onLayout={toEnd}
              renderItem={renderMessage}
            />
            <View style={{ backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
              <View style={[ui.center, { maxWidth: 760, paddingHorizontal: 16 }]}><Err>{error}</Err></View>
              {showTools ? <View style={[ui.center, { maxWidth: 760, flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12 }]}>{tools}</View> : null}
              <View style={[ui.center, { maxWidth: 760, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12 }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={showTools ? 'Hide chat tools' : 'Show chat tools: meeting, house rules, rent'} accessibilityState={{ expanded: showTools }} onPress={() => setShowTools(!showTools)}
                  style={{ width: 44, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: C.edge, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={showTools ? 'close' : 'plus'} size={20} />
                </Pressable>
                {messageBox}
              </View>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
      {safety.dialogs}
      {rentSplit.dialog}
      {houseRules.dialog}
      {meeting.dialog}
    </SafeAreaView>
  );
}

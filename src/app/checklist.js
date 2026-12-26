// Moving checklist and helplines. Ticks are kept on this device only.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';
import { Screen, Button, Card, Err, Hint, PageHeading, Progress, SectionHeading } from '../components/ui';
import { Icon } from '../components/icons';
import { CHECKLIST, HELP } from '../lib/checklist';
import { api } from '../data';
import { C } from '../theme';

const TOTAL = CHECKLIST.reduce((n, part) => n + part.items.length, 0);

export default function Checklist() {
  const [ticks, setTicks] = useState([]);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => { api.getTicks().then(setTicks).catch(() => {}); }, []));
  const toggle = (id) => api.setTick(id, !ticks.includes(id)).then(setTicks).catch((e) => setError(e.message));

  return (
    <Screen width={760}>
      <PageHeading title="Moving checklist" icon="list" intro="What to do before you meet, pay, sign and move in with someone new." />
      <Text style={{ fontSize: 15, fontWeight: '600', color: C.ink }} accessibilityLiveRegion="polite">{ticks.length} of {TOTAL} done</Text>
      <Progress value={ticks.length / TOTAL} />
      <Err>{error}</Err>
      {CHECKLIST.map((part) => (
        <Card key={part.title} style={{ paddingBottom: 6 }}>
          <SectionHeading title={part.title} icon={part.icon} style={{ marginTop: 0, marginBottom: 6 }} />
          {part.items.map(([id, title, text], i) => {
            const on = ticks.includes(id);
            return (
              <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={title} onPress={() => toggle(id)}
                style={({ hovered, pressed }) => [{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }, (hovered || pressed) && { opacity: 0.7 }]}>
                <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', borderColor: on ? C.ok : C.edge, backgroundColor: on ? C.ok : C.card }}>
                  {on ? <Icon name="check" size={16} color="#fff" width={3} /> : null}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 16, lineHeight: 24, fontWeight: '700', color: C.ink }}>{title}</Text>
                  <Hint>{text}</Hint>
                </View>
              </Pressable>
            );
          })}
        </Card>
      ))}
      <Card style={{ backgroundColor: C.soft }}>
        <SectionHeading title="If something goes wrong" icon="shield" style={{ marginTop: 0 }} />
        {HELP.map((h) => (
          <View key={h.number} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{h.title}</Text>
              <Hint>{h.text}</Hint>
            </View>
            <Button small kind="ghost" icon="phone" title={h.number} accessibilityLabel={`Call ${h.number}, ${h.title}`} onPress={() => Linking.openURL(`tel:${h.number}`).catch(() => {})} />
          </View>
        ))}
        <Hint style={{ marginTop: 8 }}>These numbers work across India. You can also report or block anyone from their profile or your chat.</Hint>
      </Card>
      <Hint>This is general advice, not legal advice. Your ticks are saved only on this device.</Hint>
    </Screen>
  );
}

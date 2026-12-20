import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { Platform, Text, View } from 'react-native';
import { api, IS_DEMO } from '../../data';
import { C } from '../../theme';

const Icon = ({ glyph, color }) => <Text style={{ fontSize: 16, lineHeight: 20, color }}>{glyph}</Text>;

function DemoTag() {
  if (!IS_DEMO) return null;
  return (
    <View style={{ backgroundColor: C.ink, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, marginRight: 12 }}>
      <Text style={{ color: C.sun, fontSize: 12, fontWeight: '700' }}>DEMO</Text>
    </View>
  );
}

export default function TabsLayout() {
  const [incoming, setIncoming] = useState(0);
  const [unread, setUnread] = useState(0);

  // Keep the Requests and Chats badges up to date.
  useEffect(() => {
    let live = true;
    const refresh = () => api.getConnections().then((cs) => {
      if (!live) return;
      setIncoming(cs.filter((c) => c.status === 'incoming').length);
      setUnread(cs.filter((c) => c.status === 'accepted' && c.unread).length);
    }).catch(() => {});
    refresh();
    const stop = api.subscribeConnections(refresh);
    return () => { live = false; stop(); };
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.sun },
        headerTintColor: C.ink,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        headerRight: () => <DemoTag />,
        tabBarActiveTintColor: C.acc,
        tabBarInactiveTintColor: C.mute,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        // On the web the default bar is a little short for the labels.
        tabBarStyle: Platform.OS === 'web' ? { height: 62, paddingBottom: 6, paddingTop: 4 } : undefined,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: ({ color }) => <Icon glyph="♥" color={color} /> }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests', tabBarBadge: incoming || undefined, tabBarIcon: ({ color }) => <Icon glyph="✉" color={color} /> }} />
      <Tabs.Screen name="chats" options={{ title: 'Chats', tabBarBadge: unread || undefined, tabBarIcon: ({ color }) => <Icon glyph="💬" color={color} /> }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: ({ color }) => <Icon glyph="●" color={color} /> }} />
    </Tabs>
  );
}

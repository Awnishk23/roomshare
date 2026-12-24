import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, IS_DEMO } from '../../data';
import { C } from '../../theme';
import { TabIcon } from '../../components/tabicons';

const MENU_WIDTH = 600; // on wide screens the menu sits together in the middle

// On wide screens the whole button is a pill. On phones only the icon gets one.
const tabOptions = (name, title, wide) => ({
  title,
  tabBarIcon: ({ color, focused }) => (
    <View style={!wide && { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? C.accSoft : 'transparent' }}>
      <TabIcon name={name} color={color} focused={focused} />
    </View>
  ),
});
const PillButton = ({ style, ...props }) => (
  <PlatformPressable {...props} hoverEffect={{ color: C.ink, hoverOpacity: 0.05 }} style={[style, { borderRadius: 24 }]} />
);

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
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 768;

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
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
        tabBarLabelStyle: wide ? { fontSize: 15, fontWeight: '600', marginStart: 12, marginEnd: 0 } : { fontSize: 12, lineHeight: 16, fontWeight: '600', marginTop: 2 },
        tabBarIconStyle: wide ? { width: 24, height: 24 } : { width: 56, height: 30 },
        tabBarItemStyle: wide && { marginHorizontal: 4 },
        tabBarActiveBackgroundColor: wide ? C.accSoft : 'transparent',
        tabBarButton: PillButton,
        tabBarBadgeStyle: {
          backgroundColor: C.acc, color: '#fff', fontSize: 11, fontWeight: '700', lineHeight: 16, height: 16, minWidth: 16, borderRadius: 8,
          ...(wide ? { top: -6, end: -8 } : { top: -2, end: 5 }),
        },
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: wide ? 8 : 4,
          paddingBottom: insets.bottom + (wide ? 8 : 4),
          paddingHorizontal: wide ? (width - MENU_WIDTH) / 2 : 0,
          borderTopColor: C.line,
          backgroundColor: C.bg,
        },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="matches" options={tabOptions('matches', 'Matches', wide)} />
      <Tabs.Screen name="requests" options={{ ...tabOptions('requests', 'Requests', wide), tabBarBadge: incoming || undefined }} />
      <Tabs.Screen name="chats" options={{ ...tabOptions('chats', 'Chats', wide), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="me" options={tabOptions('me', 'Me', wide)} />
    </Tabs>
  );
}

// The four main pages. Phones get a menu at the bottom, wide screens one at the top.
import { Tabs } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, useWide } from '../../theme';
import { useApp } from '../../state';
import { TabIcon } from '../../components/tabicons';
import { DemoTag, SiteHeader, TABS } from '../../components/nav';

const icon = (name) => ({ color, focused }) => (
  <View style={{ width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? C.accSoft : 'transparent' }}>
    <TabIcon name={name} color={color} focused={focused} />
  </View>
);
const TabButton = ({ style, ...props }) => (
  <PlatformPressable {...props} hoverEffect={{ color: C.ink, hoverOpacity: 0.05 }} style={[style, { borderRadius: 24 }]} />
);
const siteHeader = () => <SiteHeader inTabs />;

export default function TabsLayout() {
  const { badges } = useApp();
  const insets = useSafeAreaInsets();
  const wide = useWide();

  return (
    <Tabs
      tabBar={wide ? siteHeader : undefined}
      screenOptions={{
        headerShown: !wide,
        tabBarPosition: wide ? 'top' : 'bottom',
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.ink,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        headerRight: () => <DemoTag style={{ marginRight: 12 }} />,
        tabBarActiveTintColor: C.acc,
        tabBarInactiveTintColor: C.mute,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16, fontWeight: '600', marginTop: 2 },
        tabBarIconStyle: { width: 56, height: 30 },
        tabBarButton: TabButton,
        tabBarBadgeStyle: { backgroundColor: C.acc, color: '#fff', fontSize: 11, fontWeight: '700', lineHeight: 16, height: 16, minWidth: 16, borderRadius: 8, top: -2, end: 5 },
        tabBarStyle: { height: 68 + insets.bottom, paddingTop: 4, paddingBottom: insets.bottom + 4, borderTopColor: C.line, backgroundColor: C.bg },
        sceneStyle: { backgroundColor: C.page },
      }}
    >
      {TABS.map(([name, title]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: icon(name), tabBarBadge: badges[name] || undefined }} />
      ))}
    </Tabs>
  );
}

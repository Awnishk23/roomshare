// The bar along the top of the website on wide screens: logo, menu and your picture.
// Phones keep the menu at the bottom instead (see (tabs)/_layout.js).
import { router, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { IS_DEMO } from '../data';
import { useApp } from '../state';
import { C } from '../theme';
import { Icon } from './icons';
import { TabIcon } from './tabicons';
import { Avatar, Button } from './ui';

export const TABS = [['matches', 'Matches'], ['requests', 'Requests'], ['chats', 'Chats'], ['me', 'Me']];

export function DemoTag({ style }) {
  if (!IS_DEMO) return null;
  return (
    <View style={[{ backgroundColor: C.ink, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }, style]}>
      <Text style={{ color: C.sun, fontSize: 12, fontWeight: '700' }}>DEMO</Text>
    </View>
  );
}

// Two roommates under one roof. The same drawing is in the app icons in assets/ and public/.
export function Logo() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Svg width={34} height={34} viewBox="0 0 34 34" aria-hidden>
        <Rect width={34} height={34} rx={10} fill={C.ink} />
        <Path d="M7 17.5 17 9l10 8.5V26H7Z" fill={C.sun} />
        <Circle cx={13.6} cy={17.6} r={1.8} fill={C.acc} />
        <Path d="M10.6 24.4a3 4 0 0 1 6 0Z" fill={C.acc} />
        <Circle cx={20.4} cy={17.6} r={1.8} fill={C.ink} />
        <Path d="M17.4 24.4a3 4 0 0 1 6 0Z" fill={C.ink} />
      </Svg>
      <Text style={{ fontSize: 21, fontWeight: '800', letterSpacing: -0.4, color: C.ink }}>Roomshare</Text>
    </View>
  );
}

const Bar = ({ children, color = C.bg, line = true }) => (
  <View style={{ backgroundColor: color, borderBottomWidth: line ? 1 : 0, borderBottomColor: C.line, paddingHorizontal: 24 }}>
    <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', height: 72, flexDirection: 'row', alignItems: 'center', gap: 12 }}>{children}</View>
  </View>
);

// inTabs: the page showing is one of the four menu pages.
export function SiteHeader({ inTabs }) {
  const path = usePathname();
  const { me, signedIn, badges } = useApp();
  const go = (to) => (inTabs ? router.navigate(to) : router.dismissTo(to));
  const member = signedIn && me;
  return (
    <Bar>
      <Pressable accessibilityRole="link" accessibilityLabel="Roomshare, first page" onPress={() => go(member ? '/matches' : signedIn ? '/' : '/welcome')} disabled={!!signedIn && !me}><Logo /></Pressable>
      <DemoTag />
      <View style={{ flex: 1 }} />
      {member ? TABS.map(([name, title]) => {
        const on = path === `/${name}`;
        const count = badges[name];
        return (
          <Pressable key={name} accessibilityRole="link" accessibilityLabel={count ? `${title}, ${count} new` : title} aria-current={on ? 'page' : undefined} onPress={() => go(`/${name}`)}
            style={({ hovered }) => ({ height: 44, borderRadius: 22, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? C.accSoft : hovered ? C.page : 'transparent' })}>
            {name === 'me' ? <Avatar p={me} size={28} /> : <TabIcon name={name} color={on ? C.acc : C.mute} focused={on} size={22} />}
            <Text style={{ fontSize: 16, fontWeight: '600', color: on ? C.acc : C.ink }}>{title}</Text>
            {count ? (
              <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{count}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      }) : null}
    </Bar>
  );
}

// Pages opened from the menu pages (a profile, a chat...) also get a Back line.
export function StackHeader({ navigation, back, options, route }) {
  const { headerTitle, title } = options;
  return (
    <View>
      <SiteHeader />
      <View style={{ backgroundColor: C.bg, borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 24 }}>
        <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', height: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {back ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={navigation.goBack}
              style={({ hovered }) => ({ width: 40, height: 40, marginLeft: -10, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: hovered ? C.page : 'transparent' })}>
              <Icon name="back" size={20} />
            </Pressable>
          ) : null}
          {typeof headerTitle === 'function' ? headerTitle({}) : <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{title ?? route.name}</Text>}
        </View>
      </View>
    </View>
  );
}

// The bar on the first page, for people who are not signed in.
export function WelcomeHeader({ wide, links, onSignIn, onSignUp }) {
  return (
    <Bar color={C.sun} line={false}>
      <Logo />
      <View style={{ flex: 1 }} />
      {wide ? links.map(([title, onPress]) => <Button key={title} kind="link" title={title} onPress={onPress} style={{ paddingHorizontal: 12 }} textColor={C.ink} />) : null}
      <Button kind="link" title="Sign in" textColor={C.ink} onPress={onSignIn} style={{ paddingHorizontal: 12 }} />
      {wide ? <Button small title="Sign up" onPress={onSignUp} /> : null}
    </Bar>
  );
}

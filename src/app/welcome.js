// The first page of the website, for people who are not signed in.
import { useRef } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, View, ScrollView, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Badge, Button, Hint, IconLine, P, Score, s as ui } from '../components/ui';
import { Icon } from '../components/icons';
import { Logo, WelcomeHeader } from '../components/nav';
import { HomeScene } from '../components/scene';
import { LegalLinks } from '../components/legal';
import { FACTORS } from '../lib/engine';
import { IS_DEMO } from '../data';
import { useApp } from '../state';
import { C, SHADOW, useWide } from '../theme';

const STEPS = [
  ['mail', 'Sign up', 'Use your email, then make a username and password.'],
  ['answers', 'Answer 12 questions', 'Sleep, food, cleaning, guests. It takes about 5 minutes.'],
  ['list', 'See your matches', 'Best first, each with a score and the reasons behind it.'],
  ['chat', 'Start talking', 'Chat opens once you both tap Interested.'],
];
const FACTOR_ICONS = { food: 'food', clean: 'sparkles', rhythm: 'moon', habits: 'noSmoking', location: 'pin', social: 'users', budget: 'wallet', background: 'home' };
const SAFETY = [
  ['verified', 'Verified workplaces', 'A badge shows who has confirmed a work email.'],
  ['lock', 'Private contact details', 'Others never see your email. Your number is shared only if you choose to.'],
  ['shield', 'Women-only mode', 'People who joined as women and confirmed a work email can choose to see, and be seen by, only each other. We do not check ID.'],
  ['flag', 'Report and block', 'Do either from any profile or chat. Our team reviews every report.'],
];

const Band = ({ children, color, style, ...props }) => (
  <View {...props} style={[{ backgroundColor: color, paddingHorizontal: 24 }, style]}><View style={ui.wrap}>{children}</View></View>
);
const Heading = ({ children, color = C.ink, wide }) => (
  <Text accessibilityRole="header" style={{ fontSize: wide ? 44 : 32, lineHeight: wide ? 49 : 37, fontWeight: '800', letterSpacing: -1, color, maxWidth: 620 }}>{children}</Text>
);

function ExampleMatch({ style }) {
  return (
    <View style={[{ backgroundColor: C.bg, borderRadius: 20, padding: 18, width: 300, maxWidth: '100%', borderWidth: 1, borderColor: C.line, boxShadow: '0 14px 36px rgba(29,27,25,0.16)' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <Avatar p={{ id: 'example2', name: 'Meera' }} size={46} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Meera</Text>
          <Text style={{ fontSize: 14, color: C.mute }}>Example match</Text>
        </View>
        <Score value={84} size={58} />
      </View>
      <View style={{ height: 1, backgroundColor: C.line, marginBottom: 12 }} />
      <View style={{ gap: 5 }}>
        {['Both vegetarian', 'Neither smokes', 'Same area: HSR Layout'].map((t) => <IconLine key={t} icon="check" color={C.ok}>{t}</IconLine>)}
      </View>
    </View>
  );
}

export default function Welcome() {
  const { startSignup, setLoginEmail } = useApp();
  const wide = useWide();
  const { width } = useWindowDimensions();
  const scroller = useRef(null);
  const tops = useRef({});
  const place = (name) => (e) => { tops.current[name] = e.nativeEvent.layout.y; };
  const jump = (name) => () => scroller.current?.scrollTo({ y: tops.current[name], animated: true });

  const signUp = () => { setLoginEmail(''); startSignup(); router.push('/onboarding/email'); };
  const signIn = () => { setLoginEmail(''); router.push('/sign-in'); };
  const row = wide ? { flexDirection: 'row' } : null;
  const sectionSpace = wide ? 104 : 72;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.sun }} edges={['top']}>
      <WelcomeHeader wide={wide} onSignIn={signIn} onSignUp={signUp}
        links={[['How it works', jump('how')], ['Your score', jump('score')], ['Safety', jump('safety')]]} />
      <ScrollView ref={scroller} style={{ backgroundColor: C.bg }}>
        <Band color={C.sun}>
          <View style={[row, { alignItems: wide ? 'center' : 'stretch', gap: wide ? 36 : 28, paddingTop: wide ? 42 : 32 }]}>
            <View style={{ flex: wide ? 1 : undefined, minWidth: 0, paddingBottom: wide ? 72 : 0 }}>
              <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.acc, marginBottom: 22 }} />
              <Text accessibilityRole="header" aria-level={1} style={{ fontSize: width >= 1240 ? 58 : wide ? 48 : width < 360 ? 37 : 42, lineHeight: width >= 1240 ? 62 : wide ? 52 : width < 360 ? 41 : 46, fontWeight: '800', letterSpacing: wide ? -1.9 : -1.3, color: C.ink }}>
                Find a verified roommate who lives the way you do, before you land.
              </Text>
              <P style={{ fontSize: 18, lineHeight: 28, marginTop: 22, maxWidth: 470 }}>Verified people, real compatibility, lower rent. Built for people moving to Bengaluru for work.</P>
              <View style={[ui.row, { marginTop: 28, gap: 12 }]}>
                <Button title="Sign up" onPress={signUp} style={{ minHeight: 54, paddingHorizontal: 30 }} />
                <Pressable accessibilityRole="button" accessibilityLabel="Sign in" onPress={signIn} style={({ hovered, pressed }) => ({ minHeight: 54, paddingHorizontal: 26, borderRadius: 12, borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: hovered || pressed ? C.soft : 'transparent' })}>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink }}>Sign in</Text>
                </Pressable>
              </View>
            </View>
            {/* The picture sits on the bottom edge of the yellow band, so the house stands on the ground. */}
            <View style={{ flex: wide ? 1 : undefined, minWidth: 0, alignSelf: wide ? 'flex-end' : 'stretch', height: wide ? 560 : Math.min(340, (width - 48) * 0.79) }}>
              <HomeScene />
              {wide ? <ExampleMatch style={{ position: 'absolute', left: width >= 1240 ? -88 : -24, bottom: 16 }} /> : null}
            </View>
          </View>
        </Band>

        <Band onLayout={place('how')} color={C.bg} style={{ paddingVertical: sectionSpace }}>
          {wide ? null : <ExampleMatch style={{ width: '100%', marginTop: -(sectionSpace + 40), marginBottom: 52 }} />}
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.sun, marginBottom: 22 }} />
          <Heading wide={wide}>From sign-up to a first chat</Heading>
          <View style={[row, { gap: wide ? 16 : 12, marginTop: wide ? 44 : 30 }]}>
            {STEPS.map(([icon, title, text]) => (
              <View key={title} style={{ flex: wide ? 1 : undefined, minWidth: 0, backgroundColor: C.page, borderRadius: 20, padding: wide ? 22 : 20, flexDirection: wide ? 'column' : 'row', gap: wide ? 24 : 16 }}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} /></View>
                <View style={{ flex: wide ? undefined : 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 19, lineHeight: 25, fontWeight: '700', color: C.ink, marginBottom: 7 }}>{title}</Text>
                  <P style={{ color: C.mute }}>{text}</P>
                </View>
              </View>
            ))}
          </View>
        </Band>

        <Band onLayout={place('score')} color={C.accSoft} style={{ paddingVertical: sectionSpace }}>
          <View style={[row, { gap: wide ? 72 : 32, alignItems: wide ? 'center' : 'stretch' }]}>
            <View style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
              <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.acc, marginBottom: 22 }} />
              <Heading wide={wide}>Your score comes from how you really live</Heading>
              <P style={{ fontSize: 17, lineHeight: 27, marginTop: 22, maxWidth: 460 }}>We compare your answers with everyone else's and score each person out of 100. Location counts the most, then budget, cleanliness and daily rhythm.</P>
              <P style={{ fontSize: 17, lineHeight: 27, marginTop: 14, maxWidth: 460 }}>You also say how much each answer matters to you, so the things you care about weigh more.</P>
            </View>
            <View style={{ flex: wide ? 1.1 : undefined, minWidth: 0, backgroundColor: C.bg, borderRadius: 24, padding: wide ? 32 : 20, gap: 18, boxShadow: SHADOW }}>
              {FACTORS.map((x) => (
                <View key={x.f} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.accSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={FACTOR_ICONS[x.f]} size={19} color={C.acc} /></View>
                  <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                      <Text style={{ flexShrink: 1, fontSize: 16, fontWeight: '600', color: C.ink }}>{x.label}</Text>
                      <Text style={{ fontSize: 14, color: C.mute }}>{x.w} points</Text>
                    </View>
                    <View style={{ height: 7, borderRadius: 4, backgroundColor: C.accSoft }}><View style={{ height: 7, borderRadius: 4, width: `${x.w * 5}%`, backgroundColor: C.acc }} /></View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Band>

        <Band onLayout={place('safety')} color={C.ink} style={{ paddingVertical: sectionSpace }}>
          <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.sun, marginBottom: 22 }} />
          <Heading wide={wide} color={C.bg}>You decide who sees you</Heading>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: wide ? 44 : 30, gap: wide ? 20 : 12 }}>
            {SAFETY.map(([icon, title, text]) => (
              <View key={title} style={{ width: wide ? '48%' : '100%', flexGrow: wide ? 1 : 0, flexDirection: 'row', gap: 16, padding: wide ? 26 : 20, borderWidth: 1, borderColor: '#514b43', borderRadius: 20 }}>
                <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: '#38332b', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={23} color={C.sun} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 19, lineHeight: 25, fontWeight: '700', color: C.bg, marginBottom: 7 }}>{title}</Text>
                  <P style={{ color: '#d8d2c8' }}>{text}</P>
                </View>
              </View>
            ))}
          </View>
        </Band>

        <Band color={C.page} style={{ paddingVertical: wide ? 80 : 48 }}>
          <View style={[row, { backgroundColor: C.sun, borderRadius: 26, padding: wide ? 48 : 28, gap: 26, justifyContent: 'space-between', alignItems: wide ? 'center' : 'flex-start' }]}>
            <View style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
              <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.acc, marginBottom: 20 }} />
              <Heading wide={wide}>Ready to meet your next roommate?</Heading>
            </View>
            <Button title="Sign up" onPress={signUp} style={{ minHeight: 54, paddingHorizontal: 34 }} />
          </View>
        </Band>

        <Band color={C.bg} style={{ paddingTop: wide ? 52 : 40, paddingBottom: 48 }}>
          <View style={[row, { gap: 26, justifyContent: 'space-between', alignItems: wide ? 'flex-start' : 'stretch' }]}>
            <View style={{ gap: 18, flex: wide ? 1 : undefined }}>
              <Logo />
              <Hint style={{ maxWidth: 430 }}>By continuing you agree to our terms and privacy policy. You must be 18 or older.</Hint>
            </View>
            <LegalLinks />
          </View>
          {IS_DEMO ? <View style={{ marginTop: 28, paddingTop: 22, borderTopWidth: 1, borderTopColor: C.line, gap: 8 }}><Badge>Demo mode</Badge><Hint>Everyone else here is a sample profile, codes are shown on screen, and your answers stay on this device.</Hint></View> : null}
        </Band>
      </ScrollView>
    </SafeAreaView>
  );
}

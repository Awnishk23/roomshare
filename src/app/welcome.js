// The first page of the website, for people who are not signed in.
import { useRef } from 'react';
import { router } from 'expo-router';
import { Text, View, ScrollView, useWindowDimensions } from 'react-native';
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
  <Text accessibilityRole="header" style={{ fontSize: wide ? 40 : 30, lineHeight: wide ? 44 : 34, fontWeight: '800', letterSpacing: -0.9, color, maxWidth: 620 }}>{children}</Text>
);

function ExampleMatch({ style }) {
  return (
    <View style={[{ backgroundColor: C.bg, borderRadius: 18, padding: 16, width: 300, boxShadow: '0 14px 36px rgba(29,27,25,0.22)' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <Avatar p={{ id: 'example2', name: 'Meera' }} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>Meera</Text>
          <Text style={{ fontSize: 14, color: C.mute }}>Example match</Text>
        </View>
        <Score value={84} size={58} />
      </View>
      <View style={{ gap: 4 }}>
        {['Both vegetarian', 'Neither smokes', 'Same area: HSR Layout'].map((t) => <IconLine key={t} icon="check" color={C.ok}>{t}</IconLine>)}
      </View>
    </View>
  );
}

export default function Welcome() {
  const { startSignup, setLoginEmail } = useApp();
  const wide = useWide();
  const roomy = useWindowDimensions().width >= 1240; // enough space for the example card to overlap the gap
  const scroller = useRef(null);
  const tops = useRef({});
  const place = (name) => (e) => { tops.current[name] = e.nativeEvent.layout.y; };
  const jump = (name) => () => scroller.current?.scrollTo({ y: tops.current[name], animated: true });

  const signUp = () => { setLoginEmail(''); startSignup(); router.push('/onboarding/email'); };
  const signIn = () => { setLoginEmail(''); router.push('/sign-in'); };
  const row = wide ? { flexDirection: 'row' } : null;
  const gap = wide ? 88 : 56;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.sun }} edges={['top']}>
      <WelcomeHeader wide={wide} onSignIn={signIn} onSignUp={signUp}
        links={[['How it works', jump('how')], ['Your score', jump('score')], ['Safety', jump('safety')]]} />
      <ScrollView ref={scroller} style={{ backgroundColor: C.bg }}>
        <Band color={C.sun}>
          <View style={[row, { gap: wide ? 40 : 28 }]}>
            <View style={{ flex: wide ? 1 : undefined, justifyContent: 'center', paddingTop: wide ? 40 : 20, paddingBottom: wide ? 72 : 0 }}>
              <Text accessibilityRole="header" aria-level={1} style={{ fontSize: roomy ? 56 : wide ? 46 : 38, lineHeight: roomy ? 58 : wide ? 49 : 40, fontWeight: '800', letterSpacing: wide ? -1.8 : -1.2, color: C.ink }}>
                Find a verified roommate who lives the way you do, before you land.
              </Text>
              <P style={{ fontSize: 18, lineHeight: 27, marginTop: 18, maxWidth: 480 }}>Verified people, real compatibility, lower rent. Built for people moving to Bengaluru for work.</P>
              <View style={[ui.row, { marginTop: 26 }]}>
                <Button title="Sign up" onPress={signUp} style={{ minHeight: 54, paddingHorizontal: 30 }} />
                <Button kind="ghost" title="Sign in" onPress={signIn} style={{ minHeight: 54, paddingHorizontal: 26, backgroundColor: 'transparent', borderColor: C.ink }} />
              </View>
            </View>
            <View style={{ flex: wide ? 1.05 : undefined, height: wide ? 580 : 300 }}>
              <HomeScene />
              {wide ? <ExampleMatch style={{ position: 'absolute', left: roomy ? -104 : -24, bottom: 28 }} /> : null}
            </View>
          </View>
        </Band>

        <Band onLayout={place('how')} style={{ paddingVertical: gap }}>
          {wide ? null : <ExampleMatch style={{ width: '100%', marginTop: -96, marginBottom: 52 }} />}
          <Heading wide={wide}>From sign-up to a first chat</Heading>
          <View style={[row, { gap: wide ? 28 : 22, marginTop: wide ? 40 : 28 }]}>
            {STEPS.map(([icon, title, text]) => (
              <View key={title} style={[wide ? { flex: 1 } : { flexDirection: 'row' }, { gap: 16 }]}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} /></View>
                <View style={{ flex: wide ? undefined : 1 }}>
                  <Text style={{ fontSize: 19, fontWeight: '700', color: C.ink, marginBottom: 4 }}>{title}</Text>
                  <P style={{ color: C.mute }}>{text}</P>
                </View>
              </View>
            ))}
          </View>
        </Band>

        <Band onLayout={place('score')} color={C.accSoft} style={{ paddingVertical: gap }}>
          <View style={[row, { gap: wide ? 72 : 28 }]}>
            <View style={{ flex: wide ? 1 : undefined }}>
              <Heading wide={wide}>Your score comes from how you really live</Heading>
              <P style={{ fontSize: 17, lineHeight: 26, marginTop: 16, maxWidth: 460 }}>We compare your answers with everyone else's and score each person out of 100. Food habits count the most.</P>
              <P style={{ fontSize: 17, lineHeight: 26, marginTop: 12, maxWidth: 460 }}>You also say how much each answer matters to you, so the things you care about weigh more.</P>
            </View>
            <View style={{ flex: wide ? 1.1 : undefined, backgroundColor: C.bg, borderRadius: 22, padding: wide ? 28 : 20, gap: 14, boxShadow: SHADOW }}>
              {FACTORS.map((x) => (
                <View key={x.f} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <Icon name={FACTOR_ICONS[x.f]} size={20} color={C.acc} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 16, fontWeight: '600', color: C.ink }}>{x.label}</Text>
                      <Text style={{ fontSize: 15, color: C.mute }}>{x.w} points</Text>
                    </View>
                    <View style={{ height: 8, borderRadius: 4, backgroundColor: C.accSoft }}><View style={{ height: 8, borderRadius: 4, width: `${x.w * 5}%`, backgroundColor: C.acc }} /></View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Band>

        <Band onLayout={place('safety')} color={C.ink} style={{ paddingVertical: gap }}>
          <Heading wide={wide} color="#fff">You decide who sees you</Heading>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: wide ? 40 : 28, rowGap: wide ? 40 : 26 }}>
            {SAFETY.map(([icon, title, text]) => (
              <View key={title} style={{ width: wide ? '50%' : '100%', flexDirection: 'row', gap: 16, paddingRight: wide ? 48 : 0 }}>
                <Icon name={icon} size={28} color={C.sun} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 19, fontWeight: '700', color: '#fff', marginBottom: 4 }}>{title}</Text>
                  <P style={{ color: '#d8d2c8' }}>{text}</P>
                </View>
              </View>
            ))}
          </View>
        </Band>

        <Band color={C.sun} style={{ paddingVertical: wide ? 72 : 48 }}>
          <View style={[row, { gap: 24, justifyContent: 'space-between', alignItems: wide ? 'center' : 'flex-start' }]}>
            <Heading wide={wide}>Ready to meet your next roommate?</Heading>
            <Button title="Sign up" onPress={signUp} style={{ minHeight: 54, paddingHorizontal: 34 }} />
          </View>
        </Band>

        <Band style={{ paddingTop: 36, paddingBottom: 48 }}>
          <View style={[row, { gap: 20, justifyContent: 'space-between', alignItems: wide ? 'center' : 'flex-start' }]}>
            <Logo />
            <LegalLinks />
          </View>
          <Hint style={{ marginTop: 20 }}>By continuing you agree to our terms and privacy policy. You must be 18 or older.</Hint>
          {IS_DEMO ? <View style={{ marginTop: 16, gap: 8 }}><Badge>Demo mode</Badge><Hint>Everyone else here is a sample profile, codes are shown on screen, and your answers stay on this device.</Hint></View> : null}
        </Band>
      </ScrollView>
    </SafeAreaView>
  );
}

import { router } from 'expo-router';
import { Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, H1, H3, P, Hint, s as ui } from '../components/ui';
import { IS_DEMO } from '../data';
import { useApp } from '../state';
import { C } from '../theme';
import { LegalLinks } from '../components/legal';

const STEPS = ['Sign up with your email, then verify your work email', 'Answer 12 lifestyle questions in about 5 minutes', 'See ranked matches with a score and reasons', 'Chat once you both tap Interested'];

export default function Welcome() {
  const { startSignup, setLoginEmail } = useApp();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.sun }} edges={['top']}>
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: C.sun, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 }}>
          <View style={[ui.wrap, { flex: 0 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, flex: 1 }}>Roomshare</Text>
              <View style={ui.score}><Text style={ui.scoreNum}>84</Text><Text style={ui.scoreSmall}>match</Text></View>
            </View>
            <H1>Find a verified roommate who lives the way you do, before you land.</H1>
            <P style={{ fontSize: 17, marginBottom: 20 }}>Verified people, real compatibility, lower rent. Built for people moving anywhere in India for work.</P>
            <View style={ui.row}>
              <Button kind="sun" title="Sign up" onPress={() => { setLoginEmail(''); startSignup(); router.push('/onboarding/email'); }} />
              <Button kind="ghost" title="Sign in" onPress={() => { setLoginEmail(''); router.push('/sign-in'); }} />
            </View>
            <P style={{ marginTop: 12 }}>New here? Sign up. Already have an account? Sign in.</P>
          </View>
        </View>
        <View style={[ui.wrap, { padding: 20 }]}>
          <H3>How it works</H3>
          {STEPS.map((t, i) => <P key={t} style={{ marginBottom: 6 }}><Text style={{ fontWeight: '800' }}>{i + 1}. </Text>{t}</P>)}
          <Hint style={{ marginTop: 16 }}>By continuing you agree to our terms and privacy policy. You must be 18 or older.</Hint>
          <LegalLinks />
          {IS_DEMO ? <Hint style={{ marginTop: 16 }}>This is demo mode. Everyone else in it is a sample profile, codes are shown on screen, and your answers stay on this device.</Hint> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

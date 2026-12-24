// For people who already have an account: username and password.
// No password yet, or forgot it? They use an email code instead (email-code.js).
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, Hint, Field, Button, Err, Card, PageHeading, SectionHeading, s as ui } from '../components/ui';
import { C } from '../theme';
import { api, IS_DEMO } from '../data';
import { useApp } from '../state';

export default function SignIn() {
  const { reloadMe, startSignup, setLoginEmail } = useApp();
  const [who, setWho] = useState('');
  const [password, setPassword] = useState('');
  const [signedIn, setSignedIn] = useState(false); // password accepted, profile still to load
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    if (busy) return;
    if (!who.trim() || !password) return setError('Enter your username and password.');
    setBusy(true); setError('');
    try {
      if (!signedIn) { await api.signInWithPassword(who, password); setSignedIn(true); }
      // If this fails we stop here, so nobody with a profile fills it in again.
      const me = await reloadMe();
      if (!me) startSignup(); // has an account but never finished the profile
      router.replace(me ? '/matches' : '/onboarding/work-email');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  function byEmail() {
    setLoginEmail(who.includes('@') ? who.trim() : '');
    router.push('/email-code');
  }

  return (
    <Screen art width={560}>
      <PageHeading title="Welcome back" icon="lock" color={C.sun} />
      <Card>
        <SectionHeading title="Your account" icon="user" style={{ marginTop: 0 }} />
        <Field label="Username" value={who} onChangeText={(t) => { setWho(t); setError(''); }} autoCapitalize="none" autoCorrect={false}
          autoComplete="username" textContentType="username" editable={!busy && !signedIn} hint="Your email works here too." />
        <Field label="Password" value={password} onChangeText={(t) => { setPassword(t); setError(''); }} password
          autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" editable={!busy && !signedIn} onSubmitEditing={signIn} />
        <Err>{error}</Err>
        <View style={ui.row}>
          <Button kind="accent" title={signedIn ? 'Try again' : 'Sign in'} onPress={signIn} busy={busy} style={{ flex: 1 }} />
        </View>
        {IS_DEMO ? <Hint style={{ marginTop: 12 }}>Demo mode: use the username and password you made on this device.</Hint> : null}
        {signedIn ? null : (
          <>
            <View style={{ marginTop: 28 }}>
              <Hint>Forgot your password, or never made one?</Hint>
              <View style={ui.row}><Button kind="ghost" icon="mail" title="Sign in with an email code" style={{ flex: 1 }} disabled={busy} onPress={byEmail} /></View>
            </View>
            <View style={{ marginTop: 20 }}>
              <View style={[ui.row, { marginTop: 0 }]}>
              <Hint>New to Roomshare?</Hint>
              <Button kind="link" small title="Sign up instead" disabled={busy}
                onPress={() => { setLoginEmail(''); startSignup(); router.replace('/onboarding/email'); }} />
            </View>
            </View>
          </>
        )}
      </Card>
    </Screen>
  );
}

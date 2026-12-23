// Email and a one-time code. Used by both Sign up and Sign in.
// Picked the wrong one? We say so and take you to the right place.
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, H2, Hint, P, Field, Button, Err, s as ui } from './ui';
import { api, IS_DEMO } from '../data';
import { isEmail } from '../data/profile';
import { useApp } from '../state';
import { C } from '../theme';

export function EmailCode({ mode }) {
  const signUp = mode === 'sign-up';
  const { reloadMe, startSignup, loginEmail, setLoginEmail } = useApp();
  const [email, setEmail] = useState(loginEmail);
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [noAccount, setNoAccount] = useState(false); // tried to sign in without an account
  const [verified, setVerified] = useState(false); // code accepted (it only works once)
  const [hasAccount, setHasAccount] = useState(false); // tried to sign up with an account

  function changeEmail(t) {
    setEmail(t); setSent(false); setCode(''); setNoAccount(false); setError('');
  }

  function switchTo(path) {
    setLoginEmail(email.trim());
    if (path === '/onboarding/email') startSignup();
    router.replace(path);
  }

  async function send() {
    if (!isEmail(email)) return setError('Enter a valid email address.');
    setBusy(true); setError(''); setNoAccount(false);
    try {
      const r = await api.sendEmailCode(email, { newAccount: signUp });
      if (r.noAccount) return setNoAccount(true);
      setDemoCode(r.demoCode || ''); setSent(true);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function verify() {
    if (!verified && !/^\d{6,10}$/.test(code)) return setError('Enter the code we sent you.');
    setBusy(true); setError('');
    try {
      if (!verified) { await api.verifyEmailCode(email, code); setVerified(true); }
      // If this fails (no internet, say) we stop here, so nobody with a profile
      // is asked to fill it in again.
      const me = await reloadMe();
      setLoginEmail('');
      if (me && signUp) return setHasAccount(true);
      if (me) return router.replace('/matches');
      if (!signUp) startSignup(); // has an account but never finished the profile
      router.replace('/onboarding/work-email');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (hasAccount) {
    return (
      <Screen>
        <H2>You already have an account</H2>
        <P>Welcome back! This email already has a Roomshare profile, so we signed you in. There is nothing to fill in again.</P>
        <View style={ui.row}><Button title="See my matches" onPress={() => router.replace('/matches')} /></View>
      </Screen>
    );
  }

  return (
    <Screen>
      {signUp ? <Hint>Step 1 of 4</Hint> : null}
      <H2>{signUp ? 'Create your account' : 'Welcome back'}</H2>
      <Hint>{signUp
        ? 'Use your work email and you get the "Verified at your company" badge in the same step. Others never see your email.'
        : 'Enter the email you signed up with. We will email you a code, so there is no password to remember.'}</Hint>
      <Field label="Email" value={email} onChangeText={changeEmail} keyboardType="email-address" editable={!busy && !verified}
        autoCapitalize="none" autoComplete="email" textContentType="emailAddress" placeholder="name@yourcompany.com" />
      {noAccount ? (
        <>
          <Err>We could not find an account with this email. Check the spelling, or sign up if you are new.</Err>
          <View style={ui.row}>
            <Button title="Sign up with this email" onPress={() => switchTo('/onboarding/email')} />
          </View>
        </>
      ) : sent ? (
        <>
          <Field label="Enter the code we emailed you" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))}
            keyboardType="number-pad" maxLength={10} autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus editable={!verified} />
          {demoCode ? <Hint style={{ marginTop: 8 }}>Demo code: <Text style={{ fontWeight: '800', color: C.ink }}>{demoCode}</Text> (the real app sends this by email)</Hint> : null}
          {IS_DEMO ? null : <Hint style={{ marginTop: 8 }}>Can't find it? Check your spam folder.</Hint>}
          <Err>{error}</Err>
          <View style={ui.row}>
            <Button title={verified ? 'Try again' : signUp ? 'Verify' : 'Sign in'} onPress={verify} busy={busy} />
            {verified ? null : <Button kind="ghost" title="Send a new code" onPress={send} disabled={busy} />}
          </View>
        </>
      ) : (
        <>
          <Err>{error}</Err>
          <View style={ui.row}><Button title="Send code" onPress={send} busy={busy} /></View>
          {IS_DEMO || !signUp ? null : <Hint style={{ marginTop: 12 }}>We will send you a one-time code by email.</Hint>}
        </>
      )}
      {noAccount || verified ? null : (
        <View style={{ marginTop: 28 }}>
          <Hint>{signUp ? 'Already have an account?' : 'New to Roomshare?'}</Hint>
          <View style={ui.row}>
            <Button kind="ghost" small title={signUp ? 'Sign in instead' : 'Sign up instead'} disabled={busy}
              onPress={() => switchTo(signUp ? '/sign-in' : '/onboarding/email')} />
          </View>
        </View>
      )}
    </Screen>
  );
}

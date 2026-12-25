// Email and a one-time code. Used by Sign up, and by Sign in for people without a password.
// Picked the wrong one? We say so and take you to the right place.
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Hint, P, Field, Button, Err, Card, PageHeading, StepProgress, s as ui } from './ui';
import { RobotCheck } from './robotcheck';
import { api, IS_DEMO } from '../data';
import { ROBOT_KEY } from '../data/config';
import { isEmail } from '../data/profile';
import { CODE_WAIT, waitSeconds } from '../data/account';
import { useCountdown } from '../lib/countdown';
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
  const [hasAccount, setHasAccount] = useState(null); // tried to sign up with an account: { username }
  const [wait, startWait] = useCountdown(); // seconds until another code can be sent
  const [robotToken, setRobotToken] = useState(''); // from the robot check, works once
  const [round, setRound] = useState(1); // a new round starts a fresh robot check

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
    if (ROBOT_KEY && !robotToken) return setError('One moment: finish the robot check below, then press the button again.');
    setBusy(true); setError(''); setNoAccount(false);
    try {
      const r = await api.sendEmailCode(email, { newAccount: signUp, robotToken });
      if (r.noAccount) return setNoAccount(true);
      setDemoCode(r.demoCode || ''); setSent(true); startWait(CODE_WAIT);
    } catch (e) {
      const s = waitSeconds(e.message);
      // A code went out moments ago, so let them type that one.
      if (s) { startWait(s); setSent(true); setError('We just sent you a code, so please use that one. You can ask for another when the countdown ends.'); }
      else setError(e.message);
    }
    finally { setBusy(false); if (ROBOT_KEY) { setRobotToken(''); setRound((n) => n + 1); } }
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
      const account = await api.getAccount();
      if (me && signUp) return setHasAccount(account);
      if (!me && !signUp) startSignup(); // has an account but never finished the profile
      // Make a username and password, or a new password if they forgot the old one.
      router.replace('/onboarding/password');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (hasAccount) {
    return (
      <Screen art width={560}>
        <PageHeading title="You already have an account" icon="user" color={C.accSoft} />
        <Card>
          <P>Welcome back! This email already has a Roomshare profile, so we signed you in. There is nothing to fill in again.</P>
          {hasAccount.username ? null : <P style={{ marginTop: 12 }}>Next, make a username and password so signing in is quicker.</P>}
          <View style={ui.row}>
            {hasAccount.username
              ? <Button title="See my matches" onPress={() => router.replace('/matches')} />
              : <Button title="Continue" onPress={() => router.replace('/onboarding/password')} />}
          </View>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen art width={560}>
      {signUp ? <StepProgress step={1} /> : null}
      <PageHeading title={signUp ? 'Create your account' : 'Sign in with an email code'} icon="mail" color={C.accSoft} />
      <Card>
      <Hint>{signUp
        ? 'Use your work email and you get the "Verified at your company" badge in the same step. Others never see your email.'
        : 'Enter the email you signed up with and we will send you a code. Then we show you your username, and you can set a new password.'}</Hint>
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
            <Button kind="accent" title={verified ? 'Try again' : signUp ? 'Verify' : 'Sign in'} onPress={verify} busy={busy} />
            {verified ? null : <Button kind="ghost" title={wait ? `New code in ${wait}s` : 'Send a new code'} onPress={send} disabled={busy || wait > 0} />}
          </View>
        </>
      ) : (
        <>
          <Err>{error}</Err>
          <View style={ui.row}><Button kind="accent" title="Send code" onPress={send} busy={busy} style={{ flex: 1 }} /></View>
          {IS_DEMO || !signUp ? null : <Hint style={{ marginTop: 12 }}>We will send you a one-time code by email.</Hint>}
        </>
      )}
      {ROBOT_KEY && !noAccount && !verified ? <RobotCheck key={round} onToken={setRobotToken} /> : null}
      {noAccount || verified ? null : (
        <View style={{ marginTop: 28 }}>
          <View style={[ui.row, { marginTop: 0 }]}>
            <Hint>{signUp ? 'Already have an account?' : 'New to Roomshare?'}</Hint>
            <Button kind="link" small title={signUp ? 'Sign in instead' : 'Sign up instead'} disabled={busy}
              onPress={() => switchTo(signUp ? '/sign-in' : '/onboarding/email')} />
          </View>
        </View>
      )}
      </Card>
    </Screen>
  );
}

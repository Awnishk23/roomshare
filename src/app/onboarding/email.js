// Sign-up step 1: email and a one-time code. Also how people sign in again.
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, H2, Hint, Field, Button, Err, s as ui } from '../../components/ui';
import { api, IS_DEMO } from '../../data';
import { isEmail } from '../../data/profile';
import { useApp } from '../../state';
import { C } from '../../theme';

export default function Email() {
  const { reloadMe } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!isEmail(email)) return setError('Enter a valid email address.');
    setBusy(true); setError('');
    try {
      const r = await api.sendEmailCode(email);
      setDemoCode(r.demoCode || ''); setSent(true);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function verify() {
    if (!/^\d{6,10}$/.test(code)) return setError('Enter the code we sent you.');
    setBusy(true); setError('');
    try {
      await api.verifyEmailCode(email, code);
      // Someone signing in again on a new device goes straight to their matches.
      const me = await reloadMe().catch(() => null);
      router.replace(me ? '/matches' : '/onboarding/work-email');
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <Screen>
      <Hint>Step 1 of 4</Hint>
      <H2>Your email</H2>
      <Hint>Use your work email and you get the "Verified at your company" badge in the same step. Others never see your email.</Hint>
      <Field label="Email" value={email} onChangeText={(t) => { setEmail(t); setSent(false); }} keyboardType="email-address"
        autoCapitalize="none" autoComplete="email" textContentType="emailAddress" placeholder="name@yourcompany.com" />
      {sent ? (
        <>
          <Field label="Enter the code we emailed you" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 10))}
            keyboardType="number-pad" maxLength={10} autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus />
          {demoCode ? <Hint style={{ marginTop: 8 }}>Demo code: <Text style={{ fontWeight: '800', color: C.ink }}>{demoCode}</Text> (the real app sends this by email)</Hint> : null}
          {IS_DEMO ? null : <Hint style={{ marginTop: 8 }}>Can't find it? Check your spam folder.</Hint>}
          <Err>{error}</Err>
          <View style={ui.row}>
            <Button title="Verify" onPress={verify} busy={busy} />
            <Button kind="ghost" title="Send a new code" onPress={send} disabled={busy} />
          </View>
        </>
      ) : (
        <>
          <Err>{error}</Err>
          <View style={ui.row}><Button title="Send code" onPress={send} busy={busy} /></View>
          {IS_DEMO ? null : <Hint style={{ marginTop: 12 }}>We will send you a one-time code by email.</Hint>}
        </>
      )}
    </Screen>
  );
}

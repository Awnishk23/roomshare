// Sign-up step 1: phone number and one-time code.
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, H2, Hint, Field, Button, Err, Label, s as ui } from '../../components/ui';
import { api, IS_DEMO } from '../../data';
import { isIndianMobile } from '../../data/profile';
import { useApp } from '../../state';
import { C } from '../../theme';

export default function Phone() {
  const { reloadMe } = useApp();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!isIndianMobile(phone)) return setError('Enter a 10-digit Indian mobile number.');
    setBusy(true); setError('');
    try { const r = await api.sendPhoneCode(phone); setDemoCode(r.demoCode || ''); setSent(true); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code.');
    setBusy(true); setError('');
    try {
      await api.verifyPhoneCode(phone, code);
      // Someone signing in again on a new phone goes straight to their matches.
      const me = await reloadMe().catch(() => null);
      router.replace(me ? '/matches' : '/onboarding/work-email');
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <Screen>
      <Hint>Step 1 of 4</Hint>
      <H2>Your phone number</H2>
      <Hint>One account per number. We never show it to others unless you choose to share it in a chat.</Hint>
      <Label>Mobile number</Label>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: C.ink }}>+91</Text>
        <View style={{ flex: 1 }}>
          <Field accessibilityLabel="Mobile number" value={phone} onChangeText={(t) => { setPhone(t.replace(/\D/g, '').slice(0, 10)); setSent(false); }}
            keyboardType="number-pad" placeholder="98765 43210" maxLength={10} autoComplete="tel" textContentType="telephoneNumber" />
        </View>
      </View>
      {sent ? (
        <>
          <Field label="Enter the 6-digit code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" textContentType="oneTimeCode" autoFocus />
          {demoCode ? <Hint style={{ marginTop: 8 }}>Demo code: <Text style={{ fontWeight: '800', color: C.ink }}>{demoCode}</Text> (the real app sends this by SMS)</Hint> : null}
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
          {IS_DEMO ? null : <Hint style={{ marginTop: 12 }}>We will send you a one-time code by SMS.</Hint>}
        </>
      )}
    </Screen>
  );
}

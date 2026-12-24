// Sign-up step 2 (and from the Me tab later): verify your work email for the badge.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Hint, Field, Button, Err, Loading, Card, PageHeading, StepProgress, s as ui } from '../../components/ui';
import { api } from '../../data';
import { CODE_WAIT, waitSeconds } from '../../data/account';
import { useCountdown } from '../../lib/countdown';
import { useApp } from '../../state';
import { C } from '../../theme';

export default function WorkEmail() {
  const { from } = useLocalSearchParams();
  const fromMe = from === 'me';
  const { updateDraft, reloadMe } = useApp();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, startWait] = useCountdown(); // seconds until another code can be sent
  const [waiting, setWaiting] = useState(''); // company domain we have not approved yet
  const [checking, setChecking] = useState(!fromMe);

  const next = () => (fromMe ? router.back() : router.push('/onboarding/basics'));

  // Signed in with a company email? Then you are already verified: skip this step.
  useEffect(() => {
    if (fromMe) return;
    let live = true;
    api.verifyWorkFromSignIn()
      .then((r) => {
        if (!live) return;
        if (r.verified) { updateDraft({ verified: true, company: r.company }); router.replace('/onboarding/basics'); }
        else { setWaiting(r.waiting ? r.domain : ''); setChecking(false); }
      })
      .catch(() => live && setChecking(false));
    return () => { live = false; };
  }, [fromMe, updateDraft]);

  async function send() {
    setBusy(true); setError('');
    try { const r = await api.sendWorkEmailCode(email); setDemoCode(r.demoCode || ''); setSent(true); startWait(CODE_WAIT); }
    catch (e) { startWait(waitSeconds(e.message)); setError(e.message); }
    finally { setBusy(false); }
  }
  async function verify() {
    setBusy(true); setError('');
    try {
      const r = await api.verifyWorkEmailCode(email, code);
      if (r.waiting) { if (fromMe) await reloadMe(); return setWaiting(r.domain); }
      updateDraft({ verified: true, company: r.company });
      if (fromMe) await reloadMe();
      next();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (checking) return <Screen art={!fromMe} card width={fromMe ? 560 : undefined}><Loading /></Screen>;
  if (waiting) {
    return (
      <Screen art={!fromMe} width={560}>
        {fromMe ? null : <><StepProgress step={2} /><Hint>Step 2 of 4</Hint></>}
        <PageHeading title="Your work email is confirmed" icon="verified" color={C.accSoft} intro={`We do not have ${waiting} on our company list yet. We will check it, and your badge will appear once it is approved. You can use Roomshare in the meantime.`} />
        <Card><View style={ui.row}><Button title={fromMe ? 'Done' : 'Continue'} onPress={next} /></View></Card>
      </Screen>
    );
  }

  return (
    <Screen art={!fromMe} card width={560}>
      {fromMe ? null : <><StepProgress step={2} /><Hint>Step 2 of 4</Hint></>}
      <PageHeading title="Verify where you work" icon="briefcase" color={C.sun} />
      <Card>
      <Hint>Enter your company email to get the “Verified at your company” badge. Verified profiles rank higher and can use women-only mode. Others never see your email.</Hint>
      <Field label="Work email" value={email} onChangeText={(t) => { setEmail(t); setSent(false); }} keyboardType="email-address"
        autoCapitalize="none" autoComplete="email" placeholder="name@yourcompany.com" />
      {sent ? (
        <>
          <Field label="Enter the code we emailed you" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad" maxLength={6} autoFocus />
          {demoCode ? <Hint style={{ marginTop: 8 }}>Test code: <Text style={{ fontWeight: '800', color: C.ink }}>{demoCode}</Text> (the real app emails this)</Hint> : null}
          <Err>{error}</Err>
          <View style={ui.row}>
            <Button kind="accent" title="Verify" onPress={verify} busy={busy} />
            <Button kind="ghost" title={wait ? `New code in ${wait}s` : 'Send a new code'} onPress={send} disabled={busy || wait > 0} />
          </View>
        </>
      ) : (
        <>
          <Err>{error}</Err>
          <View style={ui.row}>
            <Button kind="accent" title="Send code" onPress={send} busy={busy} />
            <Button kind="ghost" title={fromMe ? 'Cancel' : 'Skip for now'} onPress={next} />
          </View>
        </>
      )}
      </Card>
    </Screen>
  );
}

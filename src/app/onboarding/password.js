// Make a username and password. Shown right after the email code when signing up,
// after signing in with an email code, and from the Me tab.
import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Screen, Hint, P, Field, Button, Err, Loading, Card, PageHeading, StepProgress, s as ui } from '../../components/ui';
import { C } from '../../theme';
import { api, IS_DEMO } from '../../data';
import { accountError } from '../../data/account';
import { useApp } from '../../state';

export default function Password() {
  const fromMe = useLocalSearchParams().from === 'me';
  const { me } = useApp();
  const [account, setAccount] = useState(null); // { username }, empty when not made yet
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => { setError(''); api.getAccount().then(setAccount).catch((e) => setError(e.message)); };
  useEffect(load, []);

  const next = () => {
    if (fromMe) return router.canGoBack() ? router.back() : router.replace('/me');
    router.replace(me ? '/matches' : '/onboarding/work-email');
  };

  async function save() {
    if (busy) return;
    const e = accountError(account.username ? { password } : { username, password });
    if (e) return setError(e);
    setBusy(true); setError('');
    try {
      await api.saveAccount({ username: account.username || username, password });
      if (fromMe) setSaved(true); else next();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  if (!account) {
    return <Screen art={!fromMe} card width={fromMe ? 560 : undefined}>{error ? <><Err>{error}</Err><View style={ui.row}><Button title="Try again" onPress={load} /></View></> : <Loading />}</Screen>;
  }
  if (saved) {
    return (
      <Screen art={!fromMe} width={560}>
        <PageHeading title="Saved" icon="check" color={C.accSoft} />
        <Card>
          <P>Next time, sign in with your username <Text style={{ fontWeight: '800' }}>{account.username || username}</Text> and your new password. Other devices have been signed out.</P>
          <View style={ui.row}><Button title="Done" onPress={next} /></View>
        </Card>
      </Screen>
    );
  }

  const has = !!account.username;
  return (
    <Screen art={!fromMe} width={560}>
      {me || has ? null : <StepProgress step={1} />}
      <PageHeading title={has ? 'Set a new password' : 'Make a username and password'} icon="lock" color={C.sun} />
      <Card>
      {me || has ? null : <Hint>Step 1 of 4</Hint>}
      <Hint>{has ? 'You will use it the next time you sign in.' : 'You will use these the next time you sign in. Other people never see your username.'}</Hint>
      {has ? (
        <P style={{ marginTop: 12 }}>Your username is <Text style={{ fontWeight: '800' }}>{account.username}</Text>.</P>
      ) : (
        <Field label="Username" value={username} onChangeText={(t) => { setUsername(t.toLowerCase().replace(/\s/g, '').slice(0, 20)); setError(''); }}
          autoCapitalize="none" autoCorrect={false} autoComplete="username-new" textContentType="username" editable={!busy}
          hint="3 to 20 characters: letters, numbers, dots and underscores." />
      )}
      <Field label={has ? 'New password' : 'Password'} value={password} onChangeText={(t) => { setPassword(t); setError(''); }} password
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" editable={!busy} onSubmitEditing={save}
        hint="At least 8 characters." />
      {IS_DEMO ? <Hint style={{ marginTop: 8 }}>Demo mode keeps this on your device only. Please don't use a real password.</Hint> : null}
      <Err>{error}</Err>
      <View style={ui.row}>
        <Button kind="accent" title={has ? 'Save password' : 'Save and continue'} onPress={save} busy={busy} />
      </View>
      {me || has ? (
        <View style={{ marginTop: 20, alignItems: 'flex-start' }}>
          <Button kind="ghost" small title={fromMe ? 'Cancel' : has ? 'Keep my old password' : 'Not now'} disabled={busy} onPress={next} />
        </View>
      ) : null}
      </Card>
    </Screen>
  );
}

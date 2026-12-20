// Last sign-up screen: see your profile the way others will, then save it.
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, H2, Hint, Button, Err, s as ui } from '../../components/ui';
import { ProfileCard } from '../../components/profile';
import { api } from '../../data';
import { useApp } from '../../state';

export default function Preview() {
  const { draft, editing, setMe } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    setBusy(true); setError('');
    try {
      await api.saveMe(draft);
      setMe(await api.getMe());
      if (!editing) { api.claimInvite(); api.announceMe(); } // no need to wait for these
      router.dismissAll();
      router.replace('/matches');
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <Screen>
      <H2>This is how others see you</H2>
      <Hint style={{ marginBottom: 14 }}>Others see your first name, company, age range and answers. Never your phone number or email.</Hint>
      <ProfileCard p={draft} />
      <Err>{error}</Err>
      <View style={ui.row}>
        <Button kind="ghost" title="Edit basics" onPress={() => router.dismissTo('/onboarding/basics')} />
        <Button kind="ghost" title="Edit answers" onPress={() => router.dismissTo('/onboarding/questions')} />
        <Button kind="accent" title={editing ? 'Save changes' : 'See my matches'} onPress={save} busy={busy} />
      </View>
    </Screen>
  );
}

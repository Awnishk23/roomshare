// Last sign-up screen: see your profile the way others will, then save it.
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, Button, Err, Card, PageHeading, s as ui } from '../../components/ui';
import { C } from '../../theme';
import { ProfileCard } from '../../components/profile';
import { api } from '../../data';
import { useApp } from '../../state';

export default function Preview() {
  const { draft, updateDraft, editing, setMe } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    setBusy(true); setError('');
    try {
      await api.saveMe(draft);
      // From the Me tab, pictures are saved there. Here a new person's picture goes up once their profile exists.
      if (!editing && draft.photo) {
        try { await api.setPhoto(draft.photo); } catch {
          updateDraft({ photo: null });
          throw new Error('Your picture could not be uploaded. Tap "See my matches" to go on without it, and add it later from the Me tab.');
        }
      }
      setMe(await api.getMe());
      if (!editing) { api.claimInvite(); api.announceMe(); } // no need to wait for these
      router.dismissAll();
      router.replace('/matches');
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <Screen art={!editing} width={850}>
      <PageHeading title="This is how others see you" icon="user" color={C.accSoft} intro="Others see your picture, first name, company, age range and answers. Never your phone number or email." />
      <ProfileCard p={draft} />
      <Card>
        <Err>{error}</Err>
        <View style={[ui.row, { marginTop: 0 }]}>
          <Button kind="ghost" title="Edit basics" onPress={() => router.dismissTo('/onboarding/basics')} />
          <Button kind="ghost" title="Edit answers" onPress={() => router.dismissTo('/onboarding/questions')} />
          <Button kind="accent" title={editing ? 'Save changes' : 'See my matches'} onPress={save} busy={busy} />
        </View>
      </Card>
    </Screen>
  );
}

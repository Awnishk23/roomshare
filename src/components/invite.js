// "Invite a friend" button. Matching only works when enough people in the city
// join, so every screen that can feel empty offers this.
import { useState } from 'react';
import { Platform, Share } from 'react-native';
import { Button, Hint } from './ui';

const APP_URL = process.env.EXPO_PUBLIC_APP_URL || 'https://lively-cassata-94dcd1.netlify.app';
const MESSAGE = `Moving to Bengaluru for work? I'm using Roomshare to find a verified roommate who lives the way I do. Join here: ${APP_URL}`;

export function InviteButton({ small = true, kind = 'ghost' }) {
  const [note, setNote] = useState('');

  async function invite() {
    setNote('');
    try {
      if (Platform.OS === 'web') {
        // Phones' browsers can open the share sheet; computers copy the message instead.
        if (navigator.share) { await navigator.share({ text: MESSAGE }); return; }
        await navigator.clipboard.writeText(MESSAGE);
        setNote('Invite message copied. Paste it into WhatsApp or anywhere else.');
        return;
      }
      await Share.share({ message: MESSAGE });
    } catch (e) {
      if (e?.name !== 'AbortError') setNote('Could not open sharing. Send your friends this link: ' + APP_URL);
    }
  }

  return (
    <>
      <Button small={small} kind={kind} title="Invite a friend" onPress={invite} />
      {note ? <Hint style={{ width: '100%' }}>{note}</Hint> : null}
    </>
  );
}

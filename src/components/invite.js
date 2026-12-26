// "Invite a friend" button. Matching only works when enough people in the city
// join, so every screen that can feel empty offers this.
import { useEffect, useState } from 'react';
import { Button, Hint } from './ui';
import { shareText } from './share';
import { api } from '../data';
import { SITE_URL } from '../site';

const message = (link) => `Moving to Bengaluru for work? I'm using Roomshare to find a verified roommate who lives the way I do. Join here: ${link}`;

// Your personal link, so we can count who joined through you.
export function useInvites() {
  const [inv, setInv] = useState({ code: '', joined: 0 });
  useEffect(() => { api.getInvites().then(setInv).catch(() => {}); }, []);
  return { ...inv, link: inv.code ? `${SITE_URL}/?ref=${inv.code}` : SITE_URL };
}

export function InviteButton({ small = true, kind = 'ghost' }) {
  const [note, setNote] = useState('');
  const { link } = useInvites();
  const MESSAGE = message(link);

  async function invite() {
    setNote('');
    const how = await shareText(MESSAGE);
    if (how === 'copied') setNote('Invite message copied. Paste it into WhatsApp or anywhere else.');
    if (how === 'failed') setNote('Could not open sharing. Send your friends this link: ' + link);
  }

  return (
    <>
      <Button small={small} kind={kind} icon="share" title="Invite a friend" onPress={invite} />
      {note ? <Hint style={{ width: '100%' }}>{note}</Hint> : null}
    </>
  );
}

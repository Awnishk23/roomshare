// Report and Block dialogs, used on profiles and in chats.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Chips, Dialog, Err, Field, P, s as ui } from './ui';
import { api } from '../data';

const REASONS = ['Fake profile', 'Asked for money', 'Harassment or abuse', 'Spam', 'Other'];
const OTHER = 'Other';

export function useSafety(person, { onBlocked } = {}) {
  const [mode, setMode] = useState(null); // 'report' | 'reported' | 'block'
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [reported, setReported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const close = () => { setMode(null); setError(''); };

  // You can report each person once, so show it if you already did.
  const personId = person?.id;
  useEffect(() => {
    let live = true;
    setReported(false);
    if (personId) api.hasReported(personId).then((r) => live && setReported(!!r)).catch(() => {});
    return () => { live = false; };
  }, [personId]);

  async function sendReport() {
    const text = details.trim();
    if (reason === OTHER && !text) return setError('Please write what happened.');
    setBusy(true); setError('');
    try { await api.report(person.id, reason === OTHER ? `${OTHER}: ${text}` : reason); setReported(true); setMode('reported'); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function doBlock() {
    setBusy(true); setError('');
    try { await api.block(person.id); close(); onBlocked?.(); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const buttons = (
    <>
      <Button small kind="ghost" icon="flag" title={reported ? 'Reported' : 'Report'} disabled={reported} onPress={() => setMode('report')} accessibilityLabel={reported ? `You reported ${person?.name}` : `Report ${person?.name}`} />
      <Button small kind="ghost" icon="ban" title="Block" onPress={() => setMode('block')} accessibilityLabel={`Block ${person?.name}`} />
    </>
  );

  const dialogs = person ? (
    <>
      <Dialog visible={mode === 'report'} title={`Report ${person.name}`} onClose={close}>
        <P style={{ marginBottom: 10 }}>What happened?</P>
        <Chips options={REASONS.map((r) => ({ label: r, value: r }))} value={reason} onChange={(r) => { setReason(r); setError(''); }} />
        {reason === OTHER ? (
          <Field label="Tell us why" value={details} onChangeText={(t) => { setDetails(t); setError(''); }} multiline maxLength={400}
            placeholder="Write what happened" hint="Only our team reads this." />
        ) : null}
        <Err>{error}</Err>
        <View style={ui.row}><Button kind="ghost" title="Cancel" onPress={close} /><Button kind="accent" title="Send report" busy={busy} onPress={sendReport} /></View>
      </Dialog>
      <Dialog visible={mode === 'reported'} title="Thanks, report sent" onClose={close}>
        <P>Our team reviews reports within 24 hours and bans verified abuse. You can also block this person.</P>
        <View style={ui.row}><Button title="Done" onPress={close} /></View>
      </Dialog>
      <Dialog visible={mode === 'block'} title={`Block ${person.name}?`} onClose={close}>
        <P>They will disappear from your matches, requests and chats, and will not see you. You can unblock them any time from the Me tab.</P>
        <Err>{error}</Err>
        <View style={ui.row}><Button kind="ghost" title="Cancel" onPress={close} /><Button kind="accent" title="Block" busy={busy} onPress={doBlock} /></View>
      </Dialog>
    </>
  ) : null;

  return { buttons, dialogs };
}

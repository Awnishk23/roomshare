// "Plan a meeting" helper in chat: pick how, when and where, send it to the chat,
// and tell a friend about it for safety.
import { useState } from 'react';
import { Button, Chips, DateStepper, Dialog, Err, Field, Hint, Label } from './ui';
import { shareText } from './share';
import { addDays, iso } from '../data/profile';
import { friendText, HOURS, hourText, KINDS, meetingError, meetingText } from '../lib/meeting';

const NOTES = {
  shared: '',
  closed: '',
  copied: 'Copied. Paste it into a message to a friend or someone in your family.',
  failed: 'Could not open sharing. Please message a friend yourself.',
};

export function useMeeting(name, onSend) {
  const [open, setOpen] = useState(false);
  const [m, setM] = useState({ kind: 0, date: iso(addDays(1)), hour: 19, place: '' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const change = (patch) => { setM({ ...m, ...patch }); setError(''); setNote(''); };

  // Runs next only if the plan is complete.
  const checked = (next) => () => {
    const problem = meetingError(m);
    setError(problem);
    if (!problem) next();
  };
  const send = checked(() => { onSend(meetingText(m)); setOpen(false); });
  const tell = checked(async () => setNote(NOTES[await shareText(friendText(m, name))]));

  const button = <Button small kind="ghost" icon="calendar" title="Plan a meeting" onPress={() => { setNote(''); setError(''); setOpen(true); }} />;
  const dialog = (
    <Dialog visible={open} title={`Plan a meeting with ${name}`} onClose={() => setOpen(false)}
      footer={<>
        <Button kind="ghost" title="Close" onPress={() => setOpen(false)} />
        <Button title="Send to chat" onPress={send} />
      </>}>
      <Label style={{ marginTop: 4 }}>How</Label>
      <Chips options={KINDS} value={m.kind} onChange={(kind) => change({ kind })} />
      <Label>Day</Label>
      <DateStepper value={m.date} min={iso(addDays(0))} onChange={(date) => change({ date })} />
      <Label>Time</Label>
      <Chips options={HOURS.map((h) => ({ label: hourText(h), value: h }))} value={m.hour} onChange={(hour) => change({ hour })} />
      <Field label={m.kind === 0 ? 'Which app? (optional)' : 'Place'} value={m.place} onChangeText={(place) => change({ place })} maxLength={120}
        placeholder={m.kind === 0 ? 'Google Meet or WhatsApp' : m.kind === 1 ? 'A cafe or mall near you both' : 'Building name and area'} />
      <Err>{error}</Err>
      <Label>Stay safe</Label>
      <Hint style={{ marginBottom: 10 }}>Let a friend or someone in your family know about this plan.</Hint>
      <Button small kind="ghost" icon="share" title="Tell a friend" style={{ alignSelf: 'flex-start' }} onPress={tell} />
      {note ? <Hint accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>{note}</Hint> : null}
    </Dialog>
  );
  return { button, dialog };
}

// "House rules" helper in chat: pick what suits you, then send it into the chat
// so you both have the same list in writing.
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chips, Dialog, Hint, Label, s as ui } from './ui';
import { RULES, rulesText } from '../lib/houserules';

export function useHouseRules(onSend) {
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState({});
  const text = rulesText(picks);
  const pick = (k, v) => setPicks({ ...picks, [k]: picks[k] === v ? undefined : v }); // tap again to undo

  const button = <Button small kind="ghost" icon="list" title="House rules" onPress={() => setOpen(true)} />;
  const dialog = (
    <Dialog visible={open} title="Agree on house rules" onClose={() => setOpen(false)}
      footer={<>
        <Button kind="ghost" title="Close" onPress={() => setOpen(false)} />
        <Button title="Send to chat" disabled={!text} onPress={() => { onSend(text); setOpen(false); }} />
      </>}>
      <Hint>Pick what you would like. Leave out anything you want to talk about first.</Hint>
      {RULES.map((r) => (
        <View key={r.k}>
          <Label>{r.t}</Label>
          <Chips options={r.o} value={picks[r.k]} onChange={(v) => pick(r.k, v)} />
        </View>
      ))}
    </Dialog>
  );
  return { button, dialog };
}

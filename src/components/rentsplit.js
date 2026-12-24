// "Split rent" helper in chat: work out each person's share, then send it
// into the chat so both people see the same numbers.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Chips, Dialog, Field, Hint, Label, s as ui } from './ui';
import { C } from '../theme';

import { splitRent, rentSplitText, num, BIG_ROOM } from '../lib/rent';

export function useRentSplit(onSend) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ rent: 0, bills: 0, deposit: 0, people: 0, extra: 0 });
  const input = { rent: v.rent, bills: v.bills, deposit: v.deposit, people: v.people + 2, bigRoomExtra: BIG_ROOM[v.extra] };
  const r = v.rent ? splitRent(input) : null;

  const button = <Button small kind="ghost" icon="calculator" title="Split rent" onPress={() => setOpen(true)} />;
  const dialog = (
    <Dialog visible={open} title="Split the rent" onClose={() => setOpen(false)}>
      <Field label="Total rent for the flat (₹ a month)" value={v.rent ? String(v.rent) : ''} onChangeText={(t) => setV({ ...v, rent: num(t) })} keyboardType="number-pad" placeholder="30000" />
      <Field label="Bills: electricity, WiFi, maid, cook (₹ a month)" value={v.bills ? String(v.bills) : ''} onChangeText={(t) => setV({ ...v, bills: num(t) })} keyboardType="number-pad" placeholder="4000" />
      <Field label="Deposit (₹)" value={v.deposit ? String(v.deposit) : ''} onChangeText={(t) => setV({ ...v, deposit: num(t) })} keyboardType="number-pad" placeholder="100000" />
      <Label>People sharing</Label>
      <Chips options={['2', '3', '4']} value={v.people} onChange={(x) => setV({ ...v, people: x })} />
      <Label>Bigger room pays more?</Label>
      <Chips options={['Split equally', '10% more', '20% more']} value={v.extra} onChange={(x) => setV({ ...v, extra: x })} />
      {r ? (
        <View style={{ marginTop: 12, backgroundColor: C.soft, borderRadius: 10, padding: 10 }}>
          <Text style={{ color: C.ink, fontSize: 15 }}>{rentSplitText(input, r)}</Text>
        </View>
      ) : <Hint style={{ marginTop: 10 }}>Enter the rent to see each person's share.</Hint>}
      <View style={ui.row}>
        <Button kind="ghost" title="Close" onPress={() => setOpen(false)} />
        <Button title="Send to chat" disabled={!r} onPress={() => { onSend(rentSplitText(input, r)); setOpen(false); }} />
      </View>
    </Dialog>
  );
  return { button, dialog };
}

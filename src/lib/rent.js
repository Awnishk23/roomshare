// Rent split maths for the chat's "Split rent" helper. No React here, so it can be tested.
const rupees = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const num = (t) => Number(String(t).replace(/\D/g, '').slice(0, 7)) || 0;
export const BIG_ROOM = [0, 10, 20]; // extra % the person in the bigger room pays

// Pure maths, exported for tests. Returns each person's monthly share and deposit.
export function splitRent({ rent, bills = 0, deposit = 0, people = 2, bigRoomExtra = 0 }) {
  const n = Math.max(2, Math.min(4, people));
  // One person has the bigger room and pays (1 + extra) parts; everyone else pays 1 part.
  const parts = n - 1 + (1 + bigRoomExtra / 100);
  const other = Math.round(rent / parts + bills / n);
  // The bigger room takes whatever is left, so the shares always add up exactly.
  const big = Math.round(rent + bills) - (n - 1) * other;
  return { big, other, deposit: Math.round(deposit / n), people: n };
}

export function rentSplitText(input, r) {
  const lines = [`Rent split for ${r.people} people (rent ${rupees(input.rent)}${input.bills ? `, bills ${rupees(input.bills)}` : ''} a month):`];
  if (r.big === r.other) lines.push(`Each person pays ${rupees(r.other)} a month.`);
  else lines.push(`Bigger room pays ${rupees(r.big)} a month, ${r.people === 2 ? 'the other room' : 'each other room'} pays ${rupees(r.other)}.`);
  if (input.deposit) lines.push(`Deposit share: ${rupees(r.deposit)} each.`);
  return lines.join('\n');
}


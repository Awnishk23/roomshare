// Words for the chat's "House rules" helper. No React here, so it can be tested.
export const RULES = [
  { k: 'rent', t: 'Rent is paid by', o: ['1st of the month', '5th of the month', '10th of the month'] },
  { k: 'bills', t: 'Bills', o: ['Split equally', 'Split by use'] },
  { k: 'cleaning', t: 'Cleaning', o: ['Take turns each week', 'Clean together', 'Hire help and split the cost'] },
  { k: 'food', t: 'Groceries', o: ['Share everything', 'Share only basics', 'Each buys their own'] },
  { k: 'guests', t: 'Overnight guests', o: ['Ask first', 'Tell each other first', 'No overnight guests'] },
  { k: 'quiet', t: 'Quiet hours start', o: ['10 pm', '11 pm', 'Midnight'] },
  { k: 'smoking', t: 'Smoking', o: ['Not in the flat', 'Balcony only', 'Allowed'] },
  { k: 'notice', t: 'Notice before moving out', o: ['1 month', '2 months', '3 months'] },
];

// picks: { rent: 1, ... } with the number of the chosen option. Rules left out are not decided yet.
export function rulesText(picks) {
  const chosen = RULES.filter((r) => r.o[picks[r.k]]);
  if (!chosen.length) return '';
  const open = RULES.filter((r) => !chosen.includes(r)).map((r) => r.t.toLowerCase());
  return [
    'House rules I suggest:',
    ...chosen.map((r) => `• ${r.t}: ${r.o[picks[r.k]].replace(/^[A-Z]/, (c) => c.toLowerCase())}`),
    ...(open.length ? [`Still to decide: ${open.join(', ')}.`] : []),
    'Does this work for you?',
  ].join('\n');
}

// Checks the "Split rent" maths used in chat. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitRent, rentSplitText } from '../src/lib/rent.js';

test('two people split equally, bills too', () => {
  const r = splitRent({ rent: 30000, bills: 4000, deposit: 100000, people: 2 });
  assert.deepEqual(r, { big: 17000, other: 17000, deposit: 50000, people: 2 });
});

test('bigger room pays 20% more and the total still adds up', () => {
  const r = splitRent({ rent: 33000, people: 3, bigRoomExtra: 20 });
  assert.equal(r.big + 2 * r.other, 33000);
  assert.ok(r.big > r.other);
});

test('the chat message is plain and complete', () => {
  const input = { rent: 30000, bills: 0, deposit: 0, people: 2, bigRoomExtra: 10 };
  const text = rentSplitText(input, splitRent(input));
  assert.match(text, /Bigger room pays ₹15,714 a month, the other room pays ₹14,286/);
});

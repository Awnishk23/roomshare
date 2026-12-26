// Checks the filters, house rules, meeting planner and moving checklist. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_FILTERS, countFilters, filterMatches } from '../src/lib/filters.js';
import { RULES, rulesText } from '../src/lib/houserules.js';
import { friendText, meetingError, meetingText } from '../src/lib/meeting.js';
import { CHECKLIST } from '../src/lib/checklist.js';

const me = { moveIn: '2027-01-10' };
const person = (id, score, p) => ({ match: { score }, profile: { id, areas: ['HSR Layout'], housing: 1, budget: 1, gender: 0, verified: true, moveIn: '2027-01-10', ...p, a: { diet: 0, smoking: 0, drinking: 0, ...p?.a } } });
const LIST = [
  person('a', 90, { moveIn: '2027-01-30', budget: 2 }),
  person('b', 80, { moveIn: '2027-01-03', budget: 0, verified: false, gender: 1, a: { diet: 3, smoking: 1 } }),
  person('c', 70, { a: { diet: 2, drinking: 1 }, housing: 0, areas: ['Domlur'] }),
];
const ids = (f, saved) => filterMatches(LIST, { ...NO_FILTERS, ...f }, me, saved).map((x) => x.profile.id).join('');

test('no filters keeps everyone, best first', () => assert.equal(ids({}), 'abc'));

test('each filter keeps the right people', () => {
  assert.equal(ids({ min: 80 }), 'ab');
  assert.equal(ids({ area: 'Domlur' }), 'c');
  assert.equal(ids({ housing: 0 }), 'c');
  assert.equal(ids({ budget: 0 }), 'b');
  assert.equal(ids({ days: 7 }), 'bc'); // exactly 7 days apart counts
  assert.equal(ids({ food: 0 }), 'ab'); // vegetarian or vegan
  assert.equal(ids({ food: 2 }), 'c');
  assert.equal(ids({ gender: 1 }), 'b');
  assert.equal(ids({ only: ['verified', 'noDrink'] }), 'a');
  assert.equal(ids({ only: ['noSmoke'] }), 'ac');
  assert.equal(ids({ saved: true }, ['c', 'gone']), 'c');
  assert.equal(ids({ saved: true }), '');
});

test('sorting does not change the original list', () => {
  assert.equal(ids({ sort: 'date' }), 'cba');
  assert.equal(ids({ sort: 'price' }), 'bca');
  assert.equal(ids({}), 'abc');
});

test('counts filters, but not sorting or the saved list', () => {
  assert.equal(countFilters({ ...NO_FILTERS, sort: 'date', saved: true }), 0);
  assert.equal(countFilters({ ...NO_FILTERS, budget: 0, food: 0, only: ['verified', 'noSmoke'] }), 4);
});

test('house rules list what was picked and what is still open', () => {
  assert.equal(rulesText({}), '');
  assert.equal(rulesText({ rent: undefined }), '');
  const some = rulesText({ rent: 1, guests: 0 });
  assert.match(some, /• Rent is paid by: 5th of the month\n• Overnight guests: ask first/);
  assert.match(some, /Still to decide: bills, cleaning/);
  const all = rulesText(Object.fromEntries(RULES.map((r) => [r.k, r.o.length - 1])));
  assert.doesNotMatch(all, /Still to decide/);
  assert.ok(all.length < 2000); // the longest chat message allowed
});

test('a meeting needs a time in the future, and a place unless it is a call', () => {
  const now = new Date('2027-01-10T18:30:00');
  const plan = { kind: 0, date: '2027-01-10', hour: 19, place: '' };
  assert.equal(meetingError(plan, now), '');
  assert.match(meetingError({ ...plan, hour: 17 }, now), /passed/);
  assert.match(meetingError({ ...plan, kind: 1, place: '  ' }, now), /place/);
  assert.equal(meetingError({ ...plan, kind: 1, place: 'Third Wave, HSR' }, now), '');
});

test('meeting messages say how, when and where', () => {
  const plan = { kind: 1, date: '2027-01-10', hour: 11, place: ' Cafe, HSR ' };
  assert.match(meetingText(plan), /^Shall we meet on Sunday,? 10 January at 11 am\?\nPlace: Cafe, HSR\n/);
  assert.match(friendText(plan, 'Neha'), /meeting Neha, who I met on Roomshare, on Sunday,? 10 January at 11 am\. Place: Cafe, HSR\./);
  assert.match(meetingText({ ...plan, kind: 0, place: '' }), /^Shall we do a video call on .* at 11 am\?\nIf/);
});

test('checklist ids are unique, because they are what gets saved', () => {
  const all = CHECKLIST.flatMap((p) => p.items.map((i) => i[0]));
  assert.equal(new Set(all).size, all.length);
});

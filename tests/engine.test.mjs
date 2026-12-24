// Checks the matching rules from the blueprint. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { match, rankMatches, hardFilter, companyFromEmail, QUESTIONS, FACTORS } from '../supabase/functions/_shared/engine.js';

const person = (id, over = {}) => {
  const imp = {}; QUESTIONS.forEach((q) => (imp[q.k] = 1));
  return {
    id, name: id, gender: 0, genderPref: 1, age: 1, hometown: 'Karnataka', langs: ['English'], company: '', role: '',
    verified: true, city: 'Bengaluru', budget: 1, areas: ['Whitefield'], moveIn: '2027-01-10', housing: 1, womenOnly: false,
    a: { bedtime: 1, work: 1, clean: 0, chores: 0, diet: 0, nonveg: 1, cooking: 1, smoking: 0, drinking: 0, guests: 0, vibe: 0, pets: 1 },
    imp, bio: '', interests: [], ...over,
  };
};

test('weights add up to 100', () => {
  assert.equal(FACTORS.reduce((s, f) => s + f.w, 0), 100);
});

test('each part of the score is worth the agreed points', () => {
  assert.deepEqual(FACTORS.map((x) => [x.f, x.w]), [
    ['location', 20], ['budget', 15], ['clean', 15], ['rhythm', 15],
    ['habits', 10], ['social', 10], ['food', 10], ['background', 5],
  ]);
});

test('losing a whole part costs exactly its points', () => {
  const same = { hometown: 'Kerala', langs: ['Malayalam'], company: 'TCS' };
  const a = person('a', same);
  assert.equal(match(a, person('b', same)).score, 100);
  assert.equal(match(a, person('b', { ...same, areas: ['Yelahanka'] })).score, 80);
  assert.equal(match(a, person('b', { ...same, hometown: 'Assam', langs: ['Assamese'], company: '' })).score, 95);
});

test('identical people score high and get three reasons', () => {
  const m = match(person('a'), person('b'));
  assert.equal(m.blocked, null);
  assert.ok(m.score >= 90, `score ${m.score}`);
  assert.equal(m.reasons.length, 3);
});

test('score is the same from both sides', () => {
  const a = person('a'), b = person('b', { a: { ...person('b').a, diet: 2, bedtime: 2 }, budget: 2 });
  assert.equal(match(a, b).score, match(b, a).score);
});

test('hard filters', () => {
  assert.equal(hardFilter(person('a'), person('b', { city: 'Pune' })), 'Different city');
  assert.match(hardFilter(person('a'), person('b', { moveIn: '2027-03-01' })), /Move-in/);
  assert.equal(hardFilter(person('a', { genderPref: 0 }), person('b', { gender: 1 })), 'Gender preference');
  assert.equal(hardFilter(person('a', { housing: 0 }), person('b', { housing: 0 })), 'Both already have a flat');
  assert.equal(hardFilter(person('a', { womenOnly: true }), person('b', { verified: false })), 'Women-only mode');
});

test('a dealbreaker hides people who answer differently', () => {
  const a = person('a', { imp: { ...person('a').imp, drinking: 2 } });
  const drinker = person('b', { a: { ...person('b').a, drinking: 2 } });
  assert.match(hardFilter(a, drinker), /Dealbreaker/);
  assert.equal(rankMatches(a, [drinker, person('c')]).length, 1);
});

test('unverified people rank lower at the same score', () => {
  const ranked = rankMatches(person('a'), [person('u', { verified: false }), person('v')]);
  assert.equal(ranked[0].id, 'v');
});

test('work email check', () => {
  assert.equal(companyFromEmail('riya@gmail.com').ok, false);
  assert.equal(companyFromEmail('not-an-email').ok, false);
  for (const d of ['yahoo.in', 'googlemail.com', 'mailinator.com']) assert.equal(companyFromEmail('x@' + d).free, true, d);
  const r = companyFromEmail('riya@infosys.com');
  assert.equal(r.ok, true);
  assert.equal(r.company, 'Infosys');
  assert.equal(companyFromEmail('x@tcs.com').company, 'TCS');
});

test('a far price range lowers the score instead of hiding', () => {
  const me = person('a', { budget: 0 });
  const [same, next, far, farthest] = [0, 1, 2, 3].map((budget) => match(me, person('b', { budget })));
  assert.ok([same, next, far, farthest].every((m) => m.blocked === null));
  assert.ok(same.score > next.score && next.score > far.score && far.score > farthest.score);
  assert.ok(far.score < 75, `score ${far.score}`); // never emailed as a great match
  assert.deepEqual(next.stretch, []);
  assert.deepEqual(far.stretch, ['Different price range']);
});

test('a smoking dealbreaker lowers the score instead of hiding, both ways', () => {
  const a = person('a', { imp: { ...person('a').imp, smoking: 2 } });
  const smoker = person('b', { a: { ...person('b').a, smoking: 2 } });
  const m = match(a, smoker);
  assert.equal(m.blocked, null);
  assert.ok(m.score < 75, `score ${m.score}`);
  assert.deepEqual(m.stretch, ['Different smoking habits']);
  assert.equal(match(smoker, a).score, m.score);
  assert.deepEqual(rankMatches(a, [smoker, person('c')]).map((x) => x.id), ['c', 'b']);
});

// Checks the matching rules from the blueprint. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { match, rankMatches, hardFilter, companyFromEmail, QUESTIONS, FACTORS, STATES, CITIES_BY_STATE, ANY_AREA, stateOf, areasIn, nearbyTo } from '../supabase/functions/_shared/engine.js';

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
  assert.equal(hardFilter(person('a'), person('b', { budget: 3 })), 'Budgets too far apart');
  assert.match(hardFilter(person('a'), person('b', { moveIn: '2027-03-01' })), /Move-in/);
  assert.equal(hardFilter(person('a', { genderPref: 0 }), person('b', { gender: 1 })), 'Gender preference');
  assert.equal(hardFilter(person('a', { housing: 0 }), person('b', { housing: 0 })), 'Both already have a flat');
  assert.equal(hardFilter(person('a', { womenOnly: true }), person('b', { verified: false })), 'Women-only mode');
});

test('all 28 states and 8 union territories, every city name used once', () => {
  assert.equal(STATES.length, 36);
  const cities = Object.values(CITIES_BY_STATE).flat();
  assert.equal(new Set(cities).size, cities.length);
  assert.ok(Object.values(CITIES_BY_STATE).every((c) => c.length > 0));
  assert.equal(stateOf('Bengaluru'), 'Karnataka');
});

test('area lists are clean and nearby works both ways round a city', () => {
  for (const city of Object.values(CITIES_BY_STATE).flat()) {
    const areas = areasIn(city);
    assert.equal(new Set(areas).size, areas.length, city);
    for (const a of areas) {
      assert.ok(nearbyTo(city, a).length > 0, `${city}: ${a}`);
      assert.ok(nearbyTo(city, a).every((n) => areas.includes(n)), `${city}: ${a}`);
    }
  }
});

test('location: same area, nearby, far apart, and any area', () => {
  const at = (id, areas) => person(id, { city: 'Pune', areas });
  const loc = (x, y) => match(at('a', x), at('b', y)).sims.location;
  assert.equal(loc(['Baner'], ['Baner']), 1);
  assert.equal(loc(['Baner'], ['Wakad']), 0.5);
  assert.equal(loc(['Baner'], ['Hadapsar']), 0);
  assert.equal(loc([ANY_AREA], ['Hadapsar']), 1);
  const small = (id) => person(id, { city: 'Gaya', areas: [ANY_AREA] });
  const m = match(small('a'), small('b'));
  assert.equal(m.blocked, null);
  assert.ok(!m.reasons.some((r) => r.includes(ANY_AREA)));
});

test('a dealbreaker hides people who answer differently', () => {
  const a = person('a', { imp: { ...person('a').imp, smoking: 2 } });
  const smoker = person('b', { a: { ...person('b').a, smoking: 2 } });
  assert.match(hardFilter(a, smoker), /Dealbreaker/);
  assert.equal(rankMatches(a, [smoker, person('c')]).length, 1);
});

test('unverified people rank lower at the same score', () => {
  const ranked = rankMatches(person('a'), [person('u', { verified: false }), person('v')]);
  assert.equal(ranked[0].id, 'v');
});

test('work email check', () => {
  assert.equal(companyFromEmail('riya@gmail.com').ok, false);
  assert.equal(companyFromEmail('not-an-email').ok, false);
  const r = companyFromEmail('riya@infosys.com');
  assert.equal(r.ok, true);
  assert.equal(r.company, 'Infosys');
  assert.equal(companyFromEmail('x@tcs.com').company, 'TCS');
});

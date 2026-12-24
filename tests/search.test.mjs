// Checks the search box on the Matches tab. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchMatches } from '../src/lib/search.js';

const person = (id, p) => ({ profile: { id, name: '', role: '', company: '', verified: false, areas: [], ...p }, match: { score: 70 } });
const LIST = [
  person('arjun', { name: 'Arjun (test)', role: 'Data analyst', areas: ['Bellandur', 'HSR Layout'] }),
  person('neha', { name: 'Neha', role: 'Product designer', areas: ['Indiranagar'], verified: true, company: 'Bluepeak Labs' }),
  person('zoe', { name: 'Zoé', role: 'Designer', areas: ['HSR Layout'], company: 'Secret Co' }),
  person('blank', { name: 'Sam', role: null, areas: undefined }),
];
const find = (text) => searchMatches(LIST, text).map((x) => x.profile.id);

test('an empty search keeps everyone in the same order', () => {
  for (const t of ['', '   ', '()']) assert.deepEqual(find(t), ['arjun', 'neha', 'zoe', 'blank']);
});

test('finds by name, area, job and verified company, ignoring case, accents and spaces', () => {
  assert.deepEqual(find('ARJ'), ['arjun']);
  assert.deepEqual(find(' hsr layout '), ['arjun', 'zoe']);
  assert.deepEqual(find('designer'), ['neha', 'zoe']);
  assert.deepEqual(find('bluepeak'), ['neha']);
  assert.deepEqual(find('zoe'), ['zoe']);
});

test('every word must match, in any order, from the start of a word', () => {
  assert.deepEqual(find('hsr des'), ['zoe']);
  assert.deepEqual(find('des hsr'), ['zoe']);
  assert.deepEqual(find('esigner'), []);
  assert.deepEqual(find('nobody'), []);
});

test('does not reveal a company that is not verified', () => {
  assert.deepEqual(find('secret'), []);
});

test('works for names in Indian scripts', () => {
  assert.equal(searchMatches([person('p', { name: 'प्रिया' })], 'प्रि').length, 1);
});

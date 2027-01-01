import test from 'node:test';
import assert from 'node:assert/strict';
import { nameOk } from '../src/lib/name.js';

test('real names are allowed, in any language', () => {
  for (const n of ['Asha', 'Mary-Jane', "D'Souza", 'D’Souza', 'A. P. Kumar', 'José', 'आशा', 'கார்த்திக்', 'ಕಾವ್ಯ', 'عمران', 'Priya (test)']) {
    assert.ok(nameOk(n), n);
  }
});

test('links, symbols and line breaks are not', () => {
  for (const n of ['evil.example', 'https://evil', 'Roomshare: verify', 'Asha\nHello', 'a@b', 'Asha 98450', 'x/y', 'www.x', 'evil。com', 'evil．com', 'Asha\u202E']) {
    assert.ok(!nameOk(n), JSON.stringify(n));
  }
});

// Runs the real notify server function with a pretend database and mailbox, so no
// real email is ever sent.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const world = globalThis.__world = {};
const fakes = {
  'npm:@supabase/supabase-js@2': 'export const createClient = () => globalThis.__world.db;',
  'npm:nodemailer@6': 'export default { createTransport: () => ({ sendMail: (m) => globalThis.__world.send(m) }) };',
};
registerHooks({
  resolve: (name, ctx, next) => (fakes[name] ? { url: 'data:text/javascript,' + encodeURIComponent(fakes[name]), shortCircuit: true } : next(name, ctx)),
});
let handler;
globalThis.Deno = {
  env: { get: (k) => ({ SMTP_USER: 'app@example.com', SMTP_PASS: 'x' })[k] },
  serve: (h) => { handler = h; },
};
await import('../supabase/functions/notify/index.js');

function table(name) {
  const filters = [];
  let insert;
  const rows = () => world.tables[name].filter((r) => filters.every(([k, v]) => r[k] === v));
  const q = {
    select: () => q, or: () => q,
    eq: (k, v) => { filters.push([k, v]); return q; },
    insert: (row) => { insert = row; return q; },
    maybeSingle: async () => ({ data: rows()[0] || null }),
    then: (done, bad) => Promise.resolve().then(() => {
      if (!insert) return { data: rows() };
      if (world.tables[name].some((r) => r.key === insert.key)) return { error: { message: 'duplicate' } };
      world.tables[name].push({ sent_at: new Date().toISOString(), ...insert });
      return { error: null };
    }).then(done, bad),
  };
  return q;
}

beforeEach(() => {
  const now = new Date().toISOString();
  world.mail = [];
  world.send = async (m) => { world.mail.push(m); };
  world.emails = { asha: 'asha@example.com', ravi: 'ravi@example.com' };
  world.tables = {
    connections: [{ id: 1, from_user: 'asha', to_user: 'ravi', status: 'accepted', created_at: now, accepted_at: now }],
    users: [{ id: 'asha', name: 'Asha', status: 'active', email_alerts: true }, { id: 'ravi', name: 'Ravi', status: 'active', email_alerts: true }],
    blocks: [], notification_log: [], work_verifications: [], messages: [],
  };
  world.db = {
    from: table,
    auth: { admin: { getUserById: async (id) => ({ data: { user: world.emails[id] ? { email: world.emails[id], email_confirmed_at: now } : null } }) } },
  };
});
const call = (type, id = 1) => handler(new Request('http://x', { method: 'POST', body: JSON.stringify({ type, id }) }));
const sentTo = () => world.mail.map((m) => m.to).sort();

test('a match emails both people, each with the other person\'s name', async () => {
  assert.equal((await call('accepted')).status, 200);
  assert.deepEqual(sentTo(), ['asha@example.com', 'ravi@example.com']);
  const asha = world.mail.find((m) => m.to === 'asha@example.com');
  assert.match(asha.subject, /match.*Ravi/);
  assert.match(world.mail.find((m) => m.to === 'ravi@example.com').subject, /match.*Asha/);
  assert.ok(!asha.text.includes('ravi@example.com'), 'never shows the other person\'s address');
});

test('a match is emailed only once, even when called twice at the same time', async () => {
  await Promise.all([call('accepted'), call('accepted')]);
  await call('accepted');
  assert.equal(world.mail.length, 2);
});

test('alerts off, or no email address, skips only that person', async () => {
  world.tables.users[0].email_alerts = false;
  await call('accepted');
  assert.deepEqual(sentTo(), ['ravi@example.com']);
  world.mail = []; world.tables.notification_log = [];
  world.tables.users[0].email_alerts = true; delete world.emails.ravi;
  await call('accepted');
  assert.deepEqual(sentTo(), ['asha@example.com']);
});

test('one failed email does not stop the other', async () => {
  world.send = async (m) => { if (m.to.startsWith('asha')) throw new Error('mailbox full'); world.mail.push(m); };
  assert.equal((await call('accepted')).status, 502);
  assert.deepEqual(sentTo(), ['ravi@example.com']);
});

test('no match email for blocked, old or unanswered requests', async () => {
  const c = world.tables.connections[0];
  world.tables.blocks = [{ blocker_id: 'ravi', blocked_id: 'asha' }];
  await call('accepted');
  world.tables.blocks = [];
  c.accepted_at = new Date(Date.now() - 3600e3).toISOString();
  await call('accepted');
  c.status = 'interested';
  await call('accepted');
  assert.equal(world.mail.length, 0);
});

test('a new request still emails only the person who received it', async () => {
  world.tables.connections[0].status = 'interested';
  assert.deepEqual(await (await call('request')).json(), { sent: true });
  assert.deepEqual(sentTo(), ['ravi@example.com']);
  assert.equal(world.mail[0].subject, 'Asha wants to share a flat with you');
});

// POST /functions/v1/notify   { type: 'request' | 'accepted' | 'message', id }
// Emails someone when they get a request, when their request is accepted, or when
// a new chat message arrives. Called by the database (see the pilot migration),
// not by the app.
//
// Anyone could call this address, so it trusts nothing in the body except the row
// id: it loads the row itself, only acts on rows from the last few minutes, and
// never emails the same thing twice (message alerts at most every 30 minutes per chat).
// Emails never include anyone's phone number or email address.
//
// Settings (Supabase > Edge Functions > Secrets), shared with work-email:
//   RESEND_API_KEY   your Resend key. Without it, nothing is sent.
//   EMAIL_FROM       e.g. "Roomshare <hello@yourdomain.in>"
//   APP_URL          link in the email (default: the Netlify site)
import { serve, json, fail, admin } from '../_shared/server.js';

const FRESH_MS = 10 * 60 * 1000;
const MESSAGE_GAP_MS = 30 * 60 * 1000;
const APP_URL = Deno.env.get('APP_URL') || 'https://lively-cassata-94dcd1.netlify.app';

const recent = (t) => t && Date.now() - new Date(t).getTime() < FRESH_MS;

serve(async (req) => {
  const { type, id } = await req.json().catch(() => ({}));
  if (!['request', 'accepted', 'message'].includes(type) || !Number.isInteger(id)) return fail('Bad request');
  const db = admin();

  let to, from, key, subject, text, gap = 0;
  if (type === 'message') {
    const { data: m } = await db.from('messages').select('id, connection_id, sender_id, is_system, sent_at').eq('id', id).maybeSingle();
    if (!m || m.is_system || !m.sender_id || !recent(m.sent_at)) return json({ skipped: 'not a new message' });
    const { data: c } = await db.from('connections').select('from_user, to_user, status').eq('id', m.connection_id).maybeSingle();
    if (!c || c.status !== 'accepted') return json({ skipped: 'chat not open' });
    from = m.sender_id;
    to = c.from_user === from ? c.to_user : c.from_user;
    key = `message:${m.connection_id}:${to}`;
    gap = MESSAGE_GAP_MS;
    subject = (n) => `New message from ${n} on Roomshare`;
    text = (n) => `${n} sent you a message on Roomshare.\n\nOpen the app to reply: ${APP_URL}/chats`;
  } else {
    const { data: c } = await db.from('connections').select('id, from_user, to_user, status, created_at, accepted_at').eq('id', id).maybeSingle();
    if (!c) return json({ skipped: 'not found' });
    if (type === 'request') {
      if (c.status !== 'interested' || !recent(c.created_at)) return json({ skipped: 'not a new request' });
      from = c.from_user; to = c.to_user;
      subject = (n) => `${n} is interested in sharing a flat with you`;
      text = (n) => `${n} tapped Interested on your Roomshare profile.\n\nSee how well you match and accept or decline: ${APP_URL}/requests`;
    } else {
      if (c.status !== 'accepted' || !recent(c.accepted_at)) return json({ skipped: 'not newly accepted' });
      // The person who sent the request hears that it was accepted.
      from = c.to_user; to = c.from_user;
      subject = (n) => `${n} accepted. Your chat is open`;
      text = (n) => `Good news: ${n} said Interested too, so your chat on Roomshare is open.\n\nSay hello: ${APP_URL}/chats`;
    }
    key = `${type}:${c.id}`;
  }

  const [{ data: sender }, { data: person }] = await Promise.all([
    db.from('users').select('name').eq('id', from).maybeSingle(),
    db.from('users').select('status, email_alerts').eq('id', to).maybeSingle(),
  ]);
  if (!sender || !person || !person.email_alerts || person.status === 'banned') return json({ skipped: 'alerts off' });
  const { data: blocked } = await db.from('blocks').select('blocker_id')
    .or(`and(blocker_id.eq.${to},blocked_id.eq.${from}),and(blocker_id.eq.${from},blocked_id.eq.${to})`);
  if (blocked?.length) return json({ skipped: 'blocked' });

  const address = await emailFor(db, to);
  if (!address) return json({ skipped: 'no email address' });

  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) return json({ skipped: 'email not set up' });

  // Claim the alert before sending, so two calls at once cannot both send.
  const { data: prev } = await db.from('notification_log').select('sent_at').eq('key', key).maybeSingle();
  if (prev && (!gap || Date.now() - new Date(prev.sent_at).getTime() < gap)) return json({ skipped: 'already sent' });
  if (prev) {
    const { data: claimed } = await db.from('notification_log').update({ sent_at: new Date().toISOString() })
      .eq('key', key).eq('sent_at', prev.sent_at).select('key');
    if (!claimed?.length) return json({ skipped: 'already sent' });
  } else {
    const { error } = await db.from('notification_log').insert({ key, user_id: to });
    if (error) return json({ skipped: 'already sent' });
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM') || 'Roomshare <onboarding@resend.dev>',
      to: [address],
      subject: subject(sender.name),
      text: text(sender.name) + '\n\nTo stop these emails, turn off "Email alerts" in the Me tab.',
    }),
  });
  if (!res.ok) {
    console.error('Resend error', res.status, await res.text());
    return fail('Email not sent', 502);
  }
  return json({ sent: true });
});

// The address someone signed in with, or else their verified work email.
async function emailFor(db, userId) {
  const { data } = await db.auth.admin.getUserById(userId);
  if (data?.user?.email && data.user.email_confirmed_at) return data.user.email;
  const { data: v } = await db.from('work_verifications').select('work_email, verified_at').eq('user_id', userId).maybeSingle();
  return v?.verified_at ? v.work_email : null;
}

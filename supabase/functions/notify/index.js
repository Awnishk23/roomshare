// POST /functions/v1/notify   { type, id }
// Emails someone when they get a request ('request'), when their request is
// accepted ('accepted'), or when a new chat message arrives ('message'). Called by
// the database (see the pilot migration), not by the app.
// Once a day the database also sends ('nudges' migration):
//   'reminder'  a request still unanswered after 2 days (once per request), and
//   'movein'    "Did you move in together?" 14 days after connecting (once per person).
//
// Anyone could call this address, so it trusts nothing in the body except the row
// id: it loads the row itself, only acts on rows from the last few minutes, and
// never emails the same thing twice (message alerts at most every 30 minutes per chat).
// Emails never include anyone's phone number or email address.
//
// Settings (Supabase > Edge Functions > Secrets), shared with work-email:
//   SMTP_USER + SMTP_PASS (free Gmail) or RESEND_API_KEY + EMAIL_FROM: how emails
//                    are sent (see _shared/mail.js). Without them, nothing is sent.
//   APP_URL          link in the email (default: the live website)
import { serve, json, fail, admin } from '../_shared/server.js';
import { mailReady, sendMail, emailFor } from '../_shared/mail.js';

const FRESH_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// Is time t between `from` and `to` days ago?
const daysAgo = (t, from, to) => { const d = (Date.now() - new Date(t).getTime()) / DAY_MS; return t && d >= from && d < to; };
const MESSAGE_GAP_MS = 30 * 60 * 1000;
const APP_URL = Deno.env.get('APP_URL') || 'https://roomshare-2u1.pages.dev';

const recent = (t) => t && Date.now() - new Date(t).getTime() < FRESH_MS;

serve(async (req) => {
  const { type, id } = await req.json().catch(() => ({}));
  if (!['request', 'accepted', 'message', 'reminder', 'movein'].includes(type) || !Number.isInteger(id)) return fail('Bad request');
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
  } else if (type === 'movein') {
    // Sent to both people, so the id says whose email this is: (connection id * 2) + 0 or 1.
    const connId = Math.floor(id / 2), side = id % 2;
    const { data: c } = await db.from('connections').select('id, from_user, to_user, status, accepted_at').eq('id', connId).maybeSingle();
    if (!c || c.status !== 'accepted' || !daysAgo(c.accepted_at, 14, 21)) return json({ skipped: 'not due' });
    to = side ? c.to_user : c.from_user;
    from = side ? c.from_user : c.to_user;
    const { data: answered } = await db.from('move_in_answers').select('moved').eq('connection_id', c.id).eq('user_id', to).maybeSingle();
    if (answered) return json({ skipped: 'already answered' });
    key = `movein:${c.id}:${to}`;
    subject = (n) => `Did you move in with ${n}?`;
    text = (n) => `It's been two weeks since you and ${n} connected on Roomshare. Did you end up moving in together?\n\n`
      + `Tap Yes or No in your chat with ${n}: ${APP_URL}/chats\n\nYour answer is private and helps us find better matches for everyone.`;
  } else {
    const { data: c } = await db.from('connections').select('id, from_user, to_user, status, created_at, accepted_at').eq('id', id).maybeSingle();
    if (!c) return json({ skipped: 'not found' });
    if (type === 'reminder') {
      if (c.status !== 'interested' || !daysAgo(c.created_at, 2, 7)) return json({ skipped: 'not due' });
      from = c.from_user; to = c.to_user;
      subject = (n) => `${n} is still waiting to hear from you`;
      text = (n) => `${n} said Interested in sharing a flat with you two days ago.\n\n`
        + `Take a look and accept or decline, so they know either way: ${APP_URL}/requests`;
    } else if (type === 'request') {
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

  if (!mailReady()) return json({ skipped: 'email not set up' });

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

  const ok = await sendMail({
    to: address,
    subject: subject(sender.name),
    text: text(sender.name) + '\n\nTo stop these emails, turn off "Email alerts" in the Me tab.',
  });
  return ok ? json({ sent: true }) : fail('Email not sent', 502);
});

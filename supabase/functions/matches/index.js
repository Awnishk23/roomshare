// POST /functions/v1/matches
// Body {}            -> your ranked matches (best first), up to 100.
// Body { ids: [...] } -> those people's profiles with their score for you (used for
//                       profiles, requests and chats). Leaves out anyone whose settings
//                       do not allow you, unless you chat or they sent you a request.
// Body { announce: true } -> called once when you finish signing up: emails your
//                       best existing matches that a great new match joined
//                       (only accounts under a day old; see announce() below).
// Runs the same engine.js as the app, on the server, so private fields stay private.
import { serve, json, fail, admin, caller } from '../_shared/server.js';
import { loadProfiles } from '../_shared/profiles.js';
import { photoLinks } from '../_shared/photos.js';
import { match, rankMatches } from '../_shared/engine.js';
import { mailReady, sendMail, emailFor } from '../_shared/mail.js';

const APP_URL = Deno.env.get('APP_URL') || 'https://lively-cassata-94dcd1.netlify.app';
const GREAT = 75;              // only tell people about strong matches
const MAX_EMAILS = 20;         // per new person
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const DAY_MS = 24 * 60 * 60 * 1000;

// What other people may see about you (blueprint: first name, company, age range, answers).
// photo is a link that expires, or null.
const publicView = (p, photo) => ({
  id: p.id, name: p.name, photo: photo || null, gender: p.gender, age: p.age, hometown: p.hometown, langs: p.langs,
  city: p.city, role: p.role, bio: p.bio, interests: p.interests, verified: p.verified,
  company: p.company, areas: p.areas, budget: p.budget, moveIn: p.moveIn, housing: p.housing,
  flat: p.flat, a: p.a, imp: p.imp,
});

serve(async (req) => {
  const db = admin();
  const user = await caller(req, db);
  if (!user) return fail('Please sign in again.', 401);
  const body = await req.json().catch(() => ({}));

  const [me] = await loadProfiles(db, { ids: [user.id] });
  if (!me) return fail('Finish your profile first.', 409);
  if (me.status === 'banned') return fail('This account was closed for breaking the Roomshare terms. Email us if you think this is a mistake.', 403);

  if (Array.isArray(body.ids)) {
    const asked = body.ids.filter((id) => typeof id === 'string' && UUID.test(id)).slice(0, 200);
    const { data: ids, error: failed } = await db.rpc('visible_people', { viewer: user.id, ids: asked });
    if (failed) throw failed;
    if (!ids.length) return json({ people: [] });
    const people = await loadProfiles(db, { ids });
    const photos = await photoLinks(db, people);
    return json({ people: people.map((p) => ({ profile: publicView(p, photos[p.id]), match: strip(match(me, p)) })) });
  }

  if (me.status !== 'active') return json({ matches: [], hidden: true });
  const { data: blocks, error } = await db.from('blocks').select('blocker_id, blocked_id')
    .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
  if (error) throw error;
  const blocked = new Set(blocks.map((b) => (b.blocker_id === user.id ? b.blocked_id : b.blocker_id)));
  const everyone = (await loadProfiles(db, { city: me.city })).filter((p) => !blocked.has(p.id) && p.id !== me.id);
  const ranked = rankMatches(me, everyone).slice(0, 100);
  if (body.announce === true) return json(await announce(db, user, me, ranked));
  const byId = Object.fromEntries(everyone.map((p) => [p.id, p]));

  if (ranked.length) {
    await db.from('matches').delete().eq('user_a', me.id);
    await db.from('matches').insert(ranked.map((m) => ({ user_a: me.id, user_b: m.id, score: m.score, top_reasons: m.reasons })));
  }
  const photos = await photoLinks(db, ranked.map((m) => byId[m.id]));
  return json({ matches: ranked.map((m) => ({ profile: publicView(byId[m.id], photos[m.id]), match: strip(m) })) });
});

const strip = (m) => ({ score: m.score, reasons: m.reasons, stretch: m.stretch, differ: m.differ, sims: m.sims });

// "A great new match just joined": emails the new person's best matches.
// Safe to call more than once: each pair is emailed at most once, each person gets
// at most one of these emails a day, and only brand-new accounts can announce.
async function announce(db, user, me, ranked) {
  if (!mailReady()) return { sent: 0, skipped: 'email not set up' };
  if (Date.now() - new Date(user.created_at).getTime() > DAY_MS) return { sent: 0, skipped: 'not a new account' };
  const best = ranked.filter((m) => m.score >= GREAT).slice(0, MAX_EMAILS);
  if (!best.length) return { sent: 0 };
  const { data: people } = await db.from('users').select('id, status, email_alerts').in('id', best.map((m) => m.id));
  const ok = new Set((people || []).filter((p) => p.status === 'active' && p.email_alerts).map((p) => p.id));
  const badge = me.verified && me.company ? ` (verified at ${me.company})` : '';
  let sent = 0;
  for (const m of best) {
    if (!ok.has(m.id)) continue;
    // One "new match" email a day per person, and never twice for the same pair.
    const dayKey = `newmatch-day:${m.id}`;
    const { data: last } = await db.from('notification_log').select('sent_at').eq('key', dayKey).maybeSingle();
    if (last && Date.now() - new Date(last.sent_at).getTime() < DAY_MS) continue;
    const { error: pairTaken } = await db.from('notification_log').insert({ key: `newmatch:${me.id}:${m.id}`, user_id: m.id });
    if (pairTaken) continue;
    if (last) await db.from('notification_log').update({ sent_at: new Date().toISOString() }).eq('key', dayKey);
    else await db.from('notification_log').insert({ key: dayKey, user_id: m.id });
    const to = await emailFor(db, m.id);
    if (!to) continue;
    const reasons = (m.reasons || []).slice(0, 3).map((r) => `- ${r}`).join('\n');
    const done = await sendMail({
      to,
      subject: `A ${m.score}% match just joined Roomshare`,
      text: `${me.name}${badge} just joined Roomshare and is a ${m.score}% match for you.\n\n${reasons}\n\n`
        + `See their profile and tap Interested: ${APP_URL}/matches\n\nTo stop these emails, turn off "Email alerts" in the Me tab.`,
    });
    if (done) sent++;
  }
  return { sent };
}

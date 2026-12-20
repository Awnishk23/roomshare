// POST /functions/v1/matches
// Body {}            -> your ranked matches (best first), up to 100.
// Body { ids: [...] } -> those people's profiles with their score for you
//                       (used for requests and chats), even if filters would hide them.
// Runs the same engine.js as the app, on the server, so private fields stay private.
import { serve, json, fail, admin, caller } from '../_shared/server.js';
import { loadProfiles } from '../_shared/profiles.js';
import { match, rankMatches } from '../_shared/engine.js';

// What other people may see about you (blueprint: first name, company, age range, answers).
const publicView = (p) => ({
  id: p.id, name: p.name, gender: p.gender, age: p.age, hometown: p.hometown, langs: p.langs,
  city: p.city, role: p.role, bio: p.bio, interests: p.interests, verified: p.verified,
  company: p.company, areas: p.areas, budget: p.budget, moveIn: p.moveIn, housing: p.housing,
  a: p.a, imp: p.imp,
});

serve(async (req) => {
  const db = admin();
  const user = await caller(req, db);
  if (!user) return fail('Please sign in again.', 401);
  const body = await req.json().catch(() => ({}));

  const [me] = await loadProfiles(db, { ids: [user.id] });
  if (!me) return fail('Finish your profile first.', 409);

  const { data: blocks, error } = await db.from('blocks').select('blocker_id, blocked_id')
    .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);
  if (error) throw error;
  const blocked = new Set(blocks.map((b) => (b.blocker_id === user.id ? b.blocked_id : b.blocker_id)));

  if (Array.isArray(body.ids)) {
    const ids = body.ids.filter((id) => typeof id === 'string' && id !== user.id && !blocked.has(id)).slice(0, 200);
    if (!ids.length) return json({ people: [] });
    const people = await loadProfiles(db, { ids });
    return json({ people: people.map((p) => ({ profile: publicView(p), match: strip(match(me, p)) })) });
  }

  if (me.status !== 'active') return json({ matches: [], hidden: true });
  const everyone = (await loadProfiles(db, { city: me.city })).filter((p) => !blocked.has(p.id) && p.id !== me.id);
  const ranked = rankMatches(me, everyone).slice(0, 100);
  const byId = Object.fromEntries(everyone.map((p) => [p.id, p]));

  if (ranked.length) {
    await db.from('matches').delete().eq('user_a', me.id);
    await db.from('matches').insert(ranked.map((m) => ({ user_a: me.id, user_b: m.id, score: m.score, top_reasons: m.reasons })));
  }
  return json({ matches: ranked.map((m) => ({ profile: publicView(byId[m.id]), match: strip(m) })) });
});

const strip = (m) => ({ score: m.score, reasons: m.reasons, differ: m.differ, sims: m.sims, blocked: m.blocked });

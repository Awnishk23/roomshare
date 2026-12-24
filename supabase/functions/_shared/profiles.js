import { QUESTIONS } from './engine.js';

// Turns database rows into the profile shape the matching engine uses.
// Phone numbers and email addresses are never put into a profile.

export function toProfile(u, pref, answers, verification) {
  const a = {}, imp = {};
  for (const r of answers || []) { a[r.question_key] = r.answer_value; imp[r.question_key] = r.importance; }
  const verified = !!verification?.verified_at;
  return {
    id: u.id,
    name: u.name,
    gender: u.gender,
    age: u.age_range,
    hometown: u.hometown || '',
    langs: u.languages || ['English'],
    city: u.city,
    role: u.role || '',
    bio: u.bio || '',
    interests: u.interests || [],
    status: u.status,
    photoPath: u.photo_path || null, // storage path, only for the server (see photos.js)
    verified,
    company: verified ? verification.company_name : '',
    areas: pref?.areas || [],
    budget: pref?.budget_band ?? 1,
    moveIn: pref?.move_in_date || null,
    housing: pref?.housing_status ?? 2,
    genderPref: pref?.gender_pref ?? 1,
    womenOnly: !!pref?.women_only,
    flat: flatFrom(pref),
    a,
    imp,
  };
}

// The room someone with a flat is offering, or null.
export function flatFrom(pref) {
  if (!pref || pref.housing_status !== 0 || pref.flat_room_rent == null) return null;
  return {
    bhk: pref.flat_bhk ?? 1, rent: pref.flat_room_rent, deposit: pref.flat_deposit ?? 0,
    furnished: pref.flat_furnished ?? 1, note: pref.flat_note || '',
  };
}

// Loads full profiles for the given user ids (or every active user in a city).
export async function loadProfiles(db, { ids, city } = {}) {
  const users = await readAll(() => {
    let q = db.from('users').select('id, name, gender, age_range, hometown, languages, city, role, bio, interests, status, photo_path');
    if (ids) q = q.in('id', ids);
    if (city) q = q.eq('city', city).eq('status', 'active');
    return q.order('id');
  });
  if (!users.length) return [];
  // For a short list of ids, ask only for those rows. For a whole city, read the
  // tables in full (fine for the first few thousand users; move to SQL after that).
  const only = (table, cols, also) => () => {
    let q = db.from(table).select(cols).order('user_id');
    if (also) q = q.order(also);
    return ids ? q.in('user_id', users.map((u) => u.id)) : q;
  };
  const [prefs, answers, verifs] = await Promise.all([
    readAll(only('preferences', '*')),
    readAll(only('answers', 'user_id, question_key, answer_value, importance', 'question_key')),
    readAll(only('work_verifications', 'user_id, company_name, verified_at')),
  ]);
  const by = (rows) => rows.reduce((m, r) => ((m[r.user_id] ||= []).push(r), m), {});
  const P = by(prefs), A = by(answers), V = by(verifs);
  return users
    .filter((u) => P[u.id]) // people who have not finished onboarding are skipped
    .map((u) => toProfile(u, P[u.id][0], A[u.id], V[u.id]?.[0]))
    .filter((p) => QUESTIONS.every((q) => p.a[q.k] in q.o)); // a missing answer would break the scores
}

// Supabase returns at most 1,000 rows per request, so read in pages.
async function readAll(makeQuery, page = 1000) {
  const out = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await makeQuery().range(from, from + page - 1);
    if (error) throw error;
    out.push(...data);
    if (data.length < page) return out;
  }
}

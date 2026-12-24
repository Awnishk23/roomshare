/* Roomshare matching engine.
   Plain JavaScript with no dependencies. The SAME file runs in two places:
   - the app (imported by src/lib/engine.js) to show scores and reasons, and
   - the Supabase Edge Function "matches" (Deno), which ranks real users on the server.
   Implements the blueprint: pass 1 hard filters, pass 2 weighted 0-100 score,
   averaged over both people's view, plus the top three reasons.

   A profile looks like:
   { id, name, gender, genderPref, age, hometown, langs, company, role, verified, city,
     budget, areas, moveIn: 'YYYY-MM-DD', housing, womenOnly, a: {question: optionIndex},
     imp: {question: 0|1|2}, bio, interests } */

// ---------- Questionnaire config (answers are stored as option indexes) ----------
export const QUESTIONS = [
  { k: 'bedtime', g: 'Daily rhythm', t: 'Usual bedtime', o: ['Before 10 pm', '10 pm to 12 am', 'After 12 am'], f: 'rhythm' },
  { k: 'work', g: 'Daily rhythm', t: 'Work pattern', o: ['Full office', 'Hybrid', 'Mostly WFH', 'Night shift'], f: 'rhythm' },
  { k: 'clean', g: 'Home', t: 'Cleanliness', o: ['Very tidy', 'Reasonably tidy', 'Relaxed'], f: 'clean' },
  { k: 'chores', g: 'Home', t: 'Sharing chores and groceries', o: ['Split everything', 'Each on their own', 'Hire help'], f: 'clean' },
  { k: 'diet', g: 'Food', t: 'Diet', o: ['Vegetarian', 'Eggetarian', 'Non-vegetarian', 'Vegan'], f: 'food' },
  { k: 'nonveg', g: 'Food', t: 'Non-veg cooked at home is okay?', o: ['Yes', 'Not in shared utensils', 'No'], f: 'food' },
  { k: 'cooking', g: 'Food', t: 'Cooking', o: ['Cook daily', 'Sometimes', 'Order in'], f: 'food' },
  { k: 'smoking', g: 'Habits', t: 'Smoking', o: ['Never', 'Outside only', 'Yes'], f: 'habits' },
  { k: 'drinking', g: 'Habits', t: 'Drinking', o: ['Never', 'Occasionally', 'Regularly'], f: 'habits' },
  { k: 'guests', g: 'Social', t: 'Guests and overnight guests', o: ['Rarely', 'Sometimes', 'Often'], f: 'social' },
  { k: 'vibe', g: 'Social', t: 'Home vibe', o: ['Quiet and private', 'Friendly', 'Social and lively'], f: 'social' },
  { k: 'pets', g: 'Social', t: 'Pets', o: ['Have one', 'Fine with them', 'No pets'], f: 'social' }
];
export const IMPORTANCE = ["Don't care", 'Prefer', 'Dealbreaker'];

export const BUDGETS = ['₹8k to 12k', '₹12k to 18k', '₹18k to 25k', '₹25k+'];
export const HOUSING = ['I have a flat', 'I need a flat', 'Open to both'];
export const AGES = ['21 to 24', '25 to 27', '28 to 30', '31+'];
export const GENDERS = ['Woman', 'Man', 'Non-binary'];
export const LANGS = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'Odia'];
export const INTERESTS = ['Cricket', 'Running', 'Gym', 'Cooking', 'Gaming', 'Music', 'Reading', 'Movies', 'Trekking', 'Photography', 'Yoga', 'Board games', 'Cycling', 'Startups', 'Dance', 'Football'];
export const HOMETOWNS = ['Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Gujarat', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

// Bengaluru areas and which ones count as "nearby" (half points for commute).
export const AREAS = {
  'Whitefield': ['Marathahalli', 'Brookefield', 'KR Puram'],
  'Brookefield': ['Whitefield', 'Marathahalli', 'KR Puram'],
  'Marathahalli': ['Whitefield', 'Brookefield', 'Bellandur', 'Indiranagar'],
  'KR Puram': ['Whitefield', 'Brookefield', 'Hebbal'],
  'Bellandur': ['Marathahalli', 'Sarjapur Road', 'HSR Layout', 'Koramangala'],
  'Sarjapur Road': ['Bellandur', 'HSR Layout', 'Electronic City'],
  'HSR Layout': ['Bellandur', 'Koramangala', 'BTM Layout', 'Sarjapur Road'],
  'Koramangala': ['HSR Layout', 'Indiranagar', 'BTM Layout', 'Bellandur'],
  'Indiranagar': ['Koramangala', 'Marathahalli', 'Domlur'],
  'Domlur': ['Indiranagar', 'Koramangala'],
  'BTM Layout': ['HSR Layout', 'Koramangala', 'JP Nagar', 'Electronic City'],
  'JP Nagar': ['BTM Layout', 'Electronic City'],
  'Electronic City': ['BTM Layout', 'JP Nagar', 'Sarjapur Road'],
  'Hebbal': ['Manyata Tech Park', 'Yelahanka', 'KR Puram'],
  'Manyata Tech Park': ['Hebbal', 'Yelahanka'],
  'Yelahanka': ['Hebbal', 'Manyata Tech Park']
};

export const FREE_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'live.com', 'rediffmail.com', 'icloud.com', 'proton.me', 'protonmail.com', 'aol.com', 'zoho.com', 'ymail.com',
  'googlemail.com', 'yahoo.in', 'outlook.in', 'hotmail.co.in', 'gmx.com', 'mail.com', 'zohomail.in', 'mailinator.com', 'yopmail.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org'];

// Points each part of the score is worth (sum 100), biggest first.
// The first page and the match profile show these labels and points in this order.
export const FACTORS = [
  { f: 'location', w: 20, label: 'Location and commute' },
  { f: 'budget', w: 15, label: 'Budget closeness' },
  { f: 'clean', w: 15, label: 'Cleanliness' },
  { f: 'rhythm', w: 15, label: 'Sleep and work rhythm' },
  { f: 'habits', w: 10, label: 'Smoking and drinking' },
  { f: 'social', w: 10, label: 'Guests and home vibe' },
  { f: 'food', w: 10, label: 'Food and diet' },
  { f: 'background', w: 5, label: 'Shared background' }
];
const IMP_MULT = [0.25, 1, 1]; // Don't care counts a quarter; Prefer and Dealbreaker count in full.

// ---------- Per-question similarity (0..1) ----------
const ord = (a, b, n) => 1 - Math.abs(a - b) / (n - 1);
const STRICT = [1, 2, 3, 0]; // diet index -> strictness rank (vegan strictest)

function dietSim(A, B) {
  const ra = STRICT[A.a.diet], rb = STRICT[B.a.diet];
  if (ra === rb) return 1;
  const strict = ra < rb ? A : B;
  const gap = Math.abs(ra - rb);
  const tol = strict.a.nonveg; // 0 Yes, 1 Not in shared utensils, 2 No
  if (gap === 1) return tol === 2 ? 0.4 : 0.75;
  return tol === 2 ? 0 : tol === 1 ? 0.5 : 0.6;
}
// Asymmetric: does A's tolerance accept what B cooks?
function nonvegSim(A, B) {
  const cooksMeat = B.a.diet === 2;
  if (!cooksMeat) return 1;
  return A.a.nonveg === 2 ? 0 : A.a.nonveg === 1 ? 0.5 : 1;
}
function workSim(a, b) {
  if (a === b) return 1;
  if (a === 3 || b === 3) return 0.1; // night shift vs day
  return Math.abs(a - b) === 1 ? 0.6 : 0.4;
}
function petsSim(a, b) {
  if ((a === 0 && b === 2) || (a === 2 && b === 0)) return 0;
  return 1;
}

export function qsim(k, A, B) {
  const a = A.a[k], b = B.a[k];
  switch (k) {
    case 'diet': return dietSim(A, B);
    case 'nonveg': return nonvegSim(A, B);
    case 'work': return workSim(a, b);
    case 'chores': return a === b ? 1 : 0.5;
    case 'pets': return petsSim(a, b);
    default: return ord(a, b, 3);
  }
}

function sharedAreas(A, B) { return A.areas.filter(x => B.areas.includes(x)); }
function nearbyAreas(A, B) {
  return A.areas.some(x => (AREAS[x] || []).some(n => B.areas.includes(n)));
}

function factorSim(f, A, B) {
  switch (f) {
    case 'food': return 0.8 * qsim('diet', A, B) + 0.2 * qsim('cooking', A, B);
    case 'clean': return 0.75 * qsim('clean', A, B) + 0.25 * qsim('chores', A, B);
    case 'rhythm': return 0.6 * qsim('bedtime', A, B) + 0.4 * qsim('work', A, B);
    case 'habits': return (qsim('smoking', A, B) + qsim('drinking', A, B)) / 2;
    case 'social': return 0.4 * qsim('guests', A, B) + 0.4 * qsim('vibe', A, B) + 0.2 * qsim('pets', A, B);
    case 'location': return sharedAreas(A, B).length ? 1 : nearbyAreas(A, B) ? 0.5 : 0;
    case 'budget': return A.budget === B.budget ? 1 : Math.abs(A.budget - B.budget) === 1 ? 0.5 : 0;
    case 'background': {
      let s = 0;
      if (A.company && A.company === B.company) s += 0.4;
      if (A.hometown && A.hometown === B.hometown) s += 0.3;
      if (A.langs.some(l => l !== 'English' && B.langs.includes(l))) s += 0.3;
      s += 0.2 * A.interests.filter(i => B.interests.includes(i)).length;
      return Math.min(1, s);
    }
  }
  return 0;
}

function factorImportance(f, P) {
  const qs = QUESTIONS.filter(q => q.f === f);
  if (!qs.length) return 1; // location, budget, background have no toggle
  return IMP_MULT[Math.max(...qs.map(q => P.imp[q.k] ?? 1))];
}

// Score from P's point of view (P's importance multipliers), 0..100.
function oneSided(P, Q, sims) {
  let num = 0, den = 0;
  for (const { f, w } of FACTORS) {
    const m = w * factorImportance(f, P);
    num += m * sims[f];
    den += m;
  }
  return den ? (100 * num) / den : 0;
}

// ---------- Pass 1: hard filters ----------
const DAY = 86400000;
export function hardFilter(A, B, opts = {}) {
  if (A.id === B.id) return 'self';
  if (A.city !== B.city) return 'Different city';
  if (Math.abs(new Date(A.moveIn) - new Date(B.moveIn)) > 30 * DAY) return 'Move-in dates more than 30 days apart';
  // The two gender rules also live in the database, see gender_settings_fit(). Change both together.
  if (A.genderPref === 0 && A.gender !== B.gender) return 'Gender preference';
  if (B.genderPref === 0 && A.gender !== B.gender) return 'Gender preference';
  if (A.womenOnly && !(B.gender === 0 && B.verified)) return 'Women-only mode';
  if (B.womenOnly && !(A.gender === 0 && A.verified)) return 'Women-only mode';
  if (A.housing === 0 && B.housing === 0) return 'Both already have a flat';
  for (const [X, Y] of [[A, B], [B, A]]) {
    for (const q of QUESTIONS) {
      if (q.k === 'smoking') continue; // lowers the score instead, see stretches()
      if (X.imp[q.k] === 2 && qsim(q.k, X, Y) < 0.5) return `Dealbreaker: ${q.t.toLowerCase()}`;
    }
  }
  return null;
}

// ---------- Stretches: big differences that lower the score instead of hiding ----------
// People may be willing to move on these, so both still see each other, lower down.
// Each cut keeps even an otherwise perfect pair under 75, the "great match" email bar.
function stretches(A, B) {
  const out = [];
  const gap = Math.abs(A.budget - B.budget);
  if (gap > 1) out.push({ text: 'Different price range', cut: gap === 2 ? 0.7 : 0.55 });
  if ((A.imp.smoking === 2 || B.imp.smoking === 2) && qsim('smoking', A, B) < 0.5) {
    out.push({ text: 'Different smoking habits', cut: 0.6 });
  }
  return out;
}

// ---------- Reasons ----------
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const BED_TXT = ['sleep before 10 pm', 'sleep between 10 pm and 12 am', 'sleep after 12 am'];
function reasons(A, B, sims) {
  const r = [];
  const add = (f, text) => r.push({ f, text, v: sims[f] * FACTORS.find(x => x.f === f).w });
  if (A.a.diet === B.a.diet) add('food', 'Both ' + low(QUESTIONS[4].o[A.a.diet]));
  else if (sims.food >= 0.6) add('food', 'Compatible food habits');
  if (A.a.bedtime === B.a.bedtime) add('rhythm', 'Both ' + BED_TXT[A.a.bedtime]);
  else if (A.a.work === B.a.work) add('rhythm', 'Same work pattern');
  if (A.a.clean === B.a.clean) add('clean', 'Both ' + low(QUESTIONS[2].o[A.a.clean]));
  if (A.a.smoking === 0 && B.a.smoking === 0) add('habits', 'Neither smokes');
  else if (sims.habits >= 0.75) add('habits', 'Similar smoking and drinking habits');
  const sh = sharedAreas(A, B);
  if (sh.length) add('location', 'Same area: ' + sh[0]);
  else if (sims.location > 0) add('location', 'Nearby areas');
  if (A.a.vibe === B.a.vibe) add('social', 'Both want a ' + low(QUESTIONS[10].o[A.a.vibe]) + ' home');
  if (A.budget === B.budget) add('budget', 'Same budget');
  if (A.company && A.company === B.company) add('background', 'Both at ' + A.company);
  else {
    const l = A.langs.find(x => x !== 'English' && B.langs.includes(x));
    if (l) add('background', 'Both speak ' + l);
    else if (A.hometown && A.hometown === B.hometown) add('background', 'Both from ' + A.hometown);
  }
  return r.sort((x, y) => y.v - x.v).slice(0, 3).map(x => x.text);
}

// ---------- Pass 2: full match ----------
export function match(A, B) {
  const blocked = hardFilter(A, B);
  const sims = {};
  for (const { f } of FACTORS) sims[f] = factorSim(f, A, B);
  const mine = oneSided(A, B, sims), theirs = oneSided(B, A, sims);
  const stretch = stretches(A, B);
  const score = Math.round(stretch.reduce((s, x) => s * x.cut, (mine + theirs) / 2));
  return {
    id: B.id, score, blocked, sims,
    reasons: reasons(A, B, sims),
    stretch: stretch.map(x => x.text), // shown on the card, so a low score explains itself
    differ: FACTORS.filter(x => sims[x.f] < 0.5 && x.f !== 'background').map(x => x.label),
    rank: score * (B.verified ? 1 : 0.9) // unverified users rank lower
  };
}

export function rankMatches(me, others) {
  return others.map(o => match(me, o)).filter(m => !m.blocked).sort((a, b) => b.rank - a.rank);
}

export function companyFromEmail(email) {
  const m = /^[^@\s]+@([a-z0-9.-]+\.[a-z]{2,})$/i.exec((email || '').trim());
  if (!m) return { ok: false, reason: 'Enter a valid email address' };
  const domain = m[1].toLowerCase();
  if (FREE_DOMAINS.includes(domain)) return { ok: false, free: true, domain, reason: 'Personal email addresses can’t get the verified badge' };
  const base = domain.split('.').filter(p => !['co', 'com', 'in', 'org', 'net', 'io', 'tech', 'ai'].includes(p)).pop() || domain;
  return { ok: true, domain, company: base.length <= 4 ? base.toUpperCase() : base.charAt(0).toUpperCase() + base.slice(1) };
}


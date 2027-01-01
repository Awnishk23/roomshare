// Real mode: talks to your Supabase project.
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY, IS_DEMO } from './config';
import { QUESTIONS } from '../lib/engine';

// Only created when settings exist, so demo mode never touches the network.
export const supabase = IS_DEMO ? null : createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Keep the sign-in fresh only while the app is open (Supabase's advice for mobile).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

const must = ({ data, error }) => { if (error) throw new Error(friendly(error)); return data; };
function friendly(error) {
  const m = error?.message || String(error);
  if (/fetch|network/i.test(m)) return 'No internet connection. Please try again.';
  return m;
}
async function uid() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user?.id;
  if (!id) throw new Error('Please sign in again.');
  return id;
}
async function fn(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = error.message;
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return data;
}

// ---------- sign in ----------
export async function init() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { signedIn: false };
  const me = await getMe().catch(() => null);
  // Left sign-up before making a password? Pick up from there.
  const needsPassword = !me && !(await getAccount().catch(() => ({ username: '?' }))).username;
  return { signedIn: true, profileDone: !!me, needsPassword };
}

// Calls onChange(true or false) once at the start, then whenever someone signs in
// or out, or the sign-in runs out. Returns a stop function.
export function subscribeSignedIn(onChange) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => onChange(!!session));
  return () => data.subscription.unsubscribe();
}

// newAccount: true for Sign up, false for Sign in. Signing in with an email that
// has no account sends nothing and returns { noAccount: true }.
// robotToken: proof from components/robotcheck.js that a person is asking. It works once.
export async function sendEmailCode(email, { newAccount, robotToken }) {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(), options: { shouldCreateUser: newAccount, captchaToken: robotToken || undefined },
  });
  if (!newAccount && error?.code === 'otp_disabled') return { noAccount: true };
  if (error?.code === 'captcha_failed') throw new Error('The robot check did not work. Please wait a few seconds and try again.');
  if (error) {
    // Supabase has its own wait between codes (SETUP.md, Part 3) and says how long is left.
    const left = /after (\d+) seconds?/i.exec(error.message)?.[1];
    if (left) throw new Error(`Please wait ${Math.max(1, Number(left))} seconds before asking for another code.`);
    throw new Error(/rate/i.test(error.message) ? 'Too many codes were sent just now. Please try again in a few minutes.' : friendly(error));
  }
  return {};
}

export async function verifyEmailCode(email, code) {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: 'email' });
  if (error) throw new Error(/expired|invalid/i.test(error.message) ? 'That code does not match or has expired.' : friendly(error));
}

// If you signed in with a company email, you get the work badge without a second code.
export async function verifyWorkFromSignIn() {
  const r = await fn('work-email', { action: 'from-sign-in' });
  return { verified: !!r.verified, company: r.company || '', waiting: !!r.waiting, domain: r.domain || '' };
}

export async function sendWorkEmailCode(email) {
  await fn('work-email', { action: 'send', email });
  return {};
}

export async function verifyWorkEmailCode(email, code) {
  const r = await fn('work-email', { action: 'verify', email, code });
  return { verified: r.verified !== false, company: r.company || '', waiting: !!r.waiting, domain: r.domain || '' };
}

// who is a username or an email.
export async function signInWithPassword(who, password) {
  const r = await fn('account', { action: 'sign-in', who, password });
  must(await supabase.auth.setSession(r.session));
}

// Your username, or '' if you have not made a username and password yet.
export async function getAccount() {
  const row = must(await supabase.from('usernames').select('username').eq('user_id', await uid()).maybeSingle());
  return { username: row?.username || '' };
}

// Sets your username and password. An empty password keeps the one you have. A new
// password signs out other devices; the server gives this one a fresh sign-in.
export async function saveAccount({ username, password }) {
  const r = await fn('account', { action: 'save', username, password });
  if (r.saved) return;
  if (!r.session) { await supabase.auth.signOut({ scope: 'local' }); return; }
  must(await supabase.auth.setSession(r.session));
}

export async function signOut() { await supabase.auth.signOut(); }

// ---------- your profile ----------
export async function getMe() {
  const id = await uid();
  const { data: s } = await supabase.auth.getSession();
  const hasPhone = !!s.session?.user?.phone;
  const [u, pref, ans, ver] = await Promise.all([
    supabase.from('users').select('*').eq('id', id).maybeSingle(),
    supabase.from('preferences').select('*').eq('user_id', id).maybeSingle(),
    supabase.from('answers').select('*').eq('user_id', id),
    supabase.from('work_verifications').select('*').eq('user_id', id).maybeSingle(),
  ]);
  const user = must(u), p = must(pref), answers = must(ans), v = must(ver);
  if (!user || !p) return null;
  const photo = user.photo_path ? (await photos().createSignedUrl(user.photo_path, 6 * 60 * 60)).data?.signedUrl || null : null;
  const a = {}, imp = {};
  for (const r of answers) { a[r.question_key] = r.answer_value; imp[r.question_key] = r.importance; }
  return {
    id, name: user.name, photo, gender: user.gender, age: user.age_range, hometown: user.hometown || '', langs: user.languages,
    city: user.city, role: user.role || '', bio: user.bio || '', interests: user.interests, status: user.status,
    verified: !!v?.verified_at, company: v?.verified_at ? v.company_name : '', waitingDomain: v?.confirmed_at && !v.verified_at ? v.domain : '',
    areas: p.areas, budget: p.budget_band, moveIn: p.move_in_date, housing: p.housing_status, genderPref: p.gender_pref,
    womenOnly: p.women_only, flat: p.housing_status === 0 && p.flat_room_rent != null ? {
      bhk: p.flat_bhk ?? 1, rent: p.flat_room_rent, deposit: p.flat_deposit ?? 0, furnished: p.flat_furnished ?? 1, note: p.flat_note || '',
    } : null, a, imp, emailAlerts: user.email_alerts !== false, hasPhone,
  };
}

// Returns whether work email is verified (used during sign-up, before the profile exists).
export async function getVerification() {
  const id = await uid();
  const v = must(await supabase.from('work_verifications').select('company_name, verified_at').eq('user_id', id).maybeSingle());
  return v?.verified_at ? { verified: true, company: v.company_name } : { verified: false, company: '' };
}

export async function saveMe(p) {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) throw new Error('Please sign in again.');
  must(await supabase.from('users').upsert({
    id: user.id, phone: user.phone || null, name: p.name.trim(), gender: p.gender, age_range: p.age, hometown: p.hometown,
    languages: p.langs, city: p.city, role: p.role.trim(), bio: p.bio.trim(), interests: p.interests,
    status: p.status === 'hidden' ? 'hidden' : 'active', email_alerts: p.emailAlerts !== false,
  }));
  must(await supabase.from('preferences').upsert({
    user_id: user.id, areas: p.areas, budget_band: p.budget, move_in_date: p.moveIn, housing_status: p.housing,
    gender_pref: p.genderPref, women_only: p.gender === 0 ? !!p.womenOnly : false,
    ...flatColumns(p),
  }));
  must(await supabase.from('answers').upsert(QUESTIONS.map((q) => ({
    user_id: user.id, question_key: q.k, answer_value: p.a[q.k], importance: p.imp[q.k] ?? 1,
  }))));
}

// Your picture is a private file in your own folder. Other people get a link to it
// from the matches function.
const photos = () => supabase.storage.from('profile-photos');
let lastPhoto = 0; // the number in the last file name used on this device

// photo: a "data:image/jpeg;base64,..." picture from components/photo.js, or null to remove yours.
export async function setPhoto(photo) {
  const id = await uid();
  const old = must(await supabase.from('users').select('photo_path').eq('id', id).single()).photo_path;
  let path = null;
  if (photo) {
    // The database allows only the names p1.jpg to p5.jpg, so nobody can fill the storage.
    // Picking a different one each time means no one keeps seeing the old picture.
    const used = Number(/\/p([1-5])\.jpg$/.exec(old || '')?.[1]) || lastPhoto;
    const free = [1, 2, 3, 4, 5].filter((n) => n !== used);
    lastPhoto = free[Math.floor(Math.random() * free.length)];
    path = `${id}/p${lastPhoto}.jpg`;
    must(await photos().remove([path])); // in case an earlier change stopped halfway
    const bytes = Uint8Array.from(atob(photo.split(',')[1]), (c) => c.charCodeAt(0));
    must(await photos().upload(path, bytes.buffer, { contentType: 'image/jpeg' }));
  }
  const { error } = await supabase.from('users').update({ photo_path: path }).eq('id', id);
  if (error) {
    if (path) await photos().remove([path]);
    throw new Error(friendly(error));
  }
  if (old) must(await photos().remove([old]));
}

// Only people with a flat keep room details; switching away clears them.
function flatColumns(p) {
  const f = p.housing === 0 ? p.flat : null;
  return {
    flat_bhk: f ? f.bhk : null, flat_room_rent: f ? Math.round(f.rent) : null, flat_deposit: f ? Math.round(f.deposit || 0) : null,
    flat_furnished: f ? f.furnished : null, flat_note: f ? (f.note || '').trim().slice(0, 200) || null : null,
  };
}

// Only on this device: people you saved, and what you ticked on the moving checklist.
// Kept per account, so two people sharing a phone do not see each other's. Both return
// the new list of ids. Changes wait for each other, so quick taps are not lost.
const listKey = (what, id) => `roomshare.${what}.${id}`;
async function readList(what) {
  try { return JSON.parse(await AsyncStorage.getItem(listKey(what, await uid()))) || []; } catch { return []; }
}
let writing = Promise.resolve();
function flip(what, id, on) {
  const next = writing.then(async () => {
    const list = [...(await readList(what)).filter((x) => x !== id), ...(on ? [id] : [])];
    await AsyncStorage.setItem(listKey(what, await uid()), JSON.stringify(list));
    return list;
  });
  writing = next.catch(() => {});
  return next;
}
export const getSaved = () => readList('saved');
export const setSaved = (personId, on) => flip('saved', personId, on);
export const getTicks = () => readList('ticks');
export const setTick = (id, on) => flip('ticks', id, on);

export async function deleteAccount() {
  const me = await uid();
  await fn('delete-account', {});
  await Promise.all(['saved', 'ticks'].map((what) => AsyncStorage.removeItem(listKey(what, me)).catch(() => {})));
  await supabase.auth.signOut();
}

// ---------- invites ----------
// Invite links look like https://.../?ref=CODE. We remember the code on this
// device until sign-up finishes, then claim it once (see the invites migration).
const REF_KEY = 'roomshare.ref';
export async function rememberInvite(code) {
  if (/^[0-9a-f]{8}$/i.test(code || '')) await AsyncStorage.setItem(REF_KEY, code.toLowerCase()).catch(() => {});
}
export async function claimInvite() {
  const code = await AsyncStorage.getItem(REF_KEY).catch(() => null);
  if (!code) return;
  await supabase.rpc('claim_invite', { code }).catch(() => {});
  await AsyncStorage.removeItem(REF_KEY).catch(() => {});
}
export async function getInvites() {
  const { data, error } = await supabase.rpc('my_invites');
  if (error || !data?.[0]) return { code: '', joined: 0 };
  return { code: data[0].code, joined: Number(data[0].joined) || 0 };
}

// ---------- matches ----------
// Called once when sign-up finishes: emails your best matches that you joined.
export async function announceMe() {
  try { await fn('matches', { announce: true }); } catch {}
}

export async function getMatches() {
  const r = await fn('matches', {});
  return { matches: r.matches || [], hidden: !!r.hidden };
}

export async function getPeople(ids) {
  if (!ids.length) return {};
  const r = await fn('matches', { ids });
  return Object.fromEntries((r.people || []).map((x) => [x.profile.id, x]));
}

export async function getPerson(id) {
  const people = await getPeople([id]);
  return people[id] || null;
}

// ---------- requests and chats ----------
export async function getConnections() {
  const me = await uid();
  const rows = must(await supabase.from('connections').select('*').order('created_at', { ascending: false }));
  const others = [...new Set(rows.map((c) => (c.from_user === me ? c.to_user : c.from_user)))];
  const people = await getPeople(others);
  const accepted = rows.filter((c) => c.status === 'accepted').map((c) => c.id);
  const last = {}, lastFromThem = {}, readAt = {}, movedIn = {};
  if (accepted.length) {
    const [msgs, reads, moves] = await Promise.all([
      supabase.from('messages').select('connection_id, sender_id, is_system, body, sent_at').in('connection_id', accepted).order('sent_at', { ascending: false }).limit(500),
      supabase.from('chat_reads').select('connection_id, last_read_at').eq('user_id', me),
      supabase.from('move_in_answers').select('connection_id, moved').eq('user_id', me),
    ]);
    for (const m of must(msgs)) {
      last[m.connection_id] ||= m.body;
      if (!m.is_system && m.sender_id !== me) lastFromThem[m.connection_id] ||= m.sent_at;
    }
    for (const r of must(reads)) readAt[r.connection_id] = r.last_read_at;
    for (const r of must(moves)) movedIn[r.connection_id] = r.moved;
  }
  return rows.flatMap((c) => {
    const mine = c.from_user === me;
    const otherId = mine ? c.to_user : c.from_user;
    const person = people[otherId];
    if (!person) return []; // blocked or deleted
    const status = c.status === 'accepted' ? 'accepted' : c.status === 'declined' ? (mine ? 'declined' : null) : mine ? 'sent' : 'incoming';
    if (!status) return [];
    return [{ id: String(c.id), other: person.profile, match: person.match, status, mine, createdAt: c.created_at, acceptedAt: c.accepted_at, movedIn: movedIn[c.id] ?? null, lastMessage: last[c.id] || '',
      unread: !!lastFromThem[c.id] && (!readAt[c.id] || new Date(lastFromThem[c.id]) > new Date(readAt[c.id])) }];
  });
}

export async function sendInterest(personId) {
  const c = must(await supabase.rpc('send_interest', { target: personId }));
  return { id: String(c.id), status: c.status === 'accepted' ? 'accepted' : 'sent' };
}

export async function respond(connId, accept) {
  must(await supabase.rpc('respond_interest', { conn_id: Number(connId), accept }));
}

const toMsg = (me) => (m) => ({ id: String(m.id), mine: m.sender_id === me, system: m.is_system, body: m.body, at: m.sent_at });

export async function getMessages(connId) {
  const me = await uid();
  const rows = must(await supabase.from('messages').select('*').eq('connection_id', Number(connId)).order('sent_at').limit(1000));
  return rows.map(toMsg(me));
}

export async function sendMessage(connId, body) {
  const me = await uid();
  must(await supabase.from('messages').insert({ connection_id: Number(connId), sender_id: me, body }));
}

// Supabase reuses a channel that has the same name, and a channel cannot take new
// listeners once it is live. Several screens listen at the same time, so each
// listener gets its own channel name.
let channelCount = 0;
const channelName = (base) => `${base}-${++channelCount}-${Date.now()}`;

// Calls onMessage for every new message in this chat, live. Returns a stop function.
export function subscribeMessages(connId, onMessage) {
  let me = null;
  uid().then((id) => (me = id)).catch(() => {});
  const ch = supabase
    .channel(channelName('chat-' + connId))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `connection_id=eq.${Number(connId)}` },
      (payload) => onMessage(toMsg(me)(payload.new)))
    .subscribe();
  return () => supabase.removeChannel(ch);
}

// Reading a chat, or answering "Did you move in?", changes nothing other people see, so
// it is announced only on this device.
const localListeners = new Set();

export async function markRead(connId) {
  const me = await uid();
  must(await supabase.from('chat_reads').upsert({ user_id: me, connection_id: Number(connId), last_read_at: new Date().toISOString() }));
  localListeners.forEach((f) => f());
}

// Calls onChange whenever a request or chat changes. Returns a stop function.
export function subscribeConnections(onChange) {
  localListeners.add(onChange);
  const ch = supabase
    .channel(channelName('connections'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'connections' }, () => onChange())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => onChange())
    .subscribe();
  return () => { localListeners.delete(onChange); supabase.removeChannel(ch); };
}

export async function shareNumber(connId) { must(await supabase.rpc('share_my_number', { conn_id: Number(connId) })); }
// Your own answer. The other person cannot see it.
export async function setMovedIn(connId, moved) {
  must(await supabase.rpc('set_moved_in', { conn_id: Number(connId), moved }));
  localListeners.forEach((f) => f());
}

// ---------- safety ----------
export async function hasReported(personId) { return must(await supabase.rpc('has_reported', { target: personId })); }
export async function report(personId, reason) {
  const me = await uid();
  const res = await supabase.from('reports').insert({ reporter_id: me, reported_id: personId, reason });
  if (res.error?.code === '23505') throw new Error('You have already reported this person.'); // the database allows one each
  must(res);
}
export async function block(personId) { must(await supabase.rpc('block_user', { target: personId })); }
export async function unblock(personId) { must(await supabase.rpc('unblock_user', { target: personId })); }
// People you blocked, newest first: [{ id, name }]
export async function getBlocked() { return must(await supabase.rpc('my_blocks')); }

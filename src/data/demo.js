// Demo mode: works with no accounts or keys. Everyone else is a sample profile,
// codes are shown on screen, replies are scripted and your data stays on this device.
// Has exactly the same functions as supabase.js, so screens don't care which is used.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { match, rankMatches, companyFromEmail } from '../lib/engine';
import { samples } from './samples';
import { blankProfile, today } from './profile';

const KEY = 'roomshare-demo-v2';
const SAMPLES = samples(today());
const byId = (id) => SAMPLES.find((p) => p.id === id);
const REPLIES = [
  'Hi! Nice to meet you. When are you planning to move in?',
  'Sounds good. I mostly look around the areas on my profile, but I am flexible.',
  'Would a quick video call this weekend work for you?',
  'Great. Let us also agree on rent split and deposit before visiting flats.',
  'Perfect, talk soon!',
];
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const newCode = (digits) => String(Math.floor(Math.random() * 10 ** digits)).padStart(digits, '0');

let S = null;
const fresh = () => ({ signedIn: false, phone: '', signInCode: '', email: '', emailCode: '', verified: false, company: '', me: null, conns: {}, blocked: [], reports: [], seeded: false });
async function load() {
  if (S) return S;
  try { const t = await AsyncStorage.getItem(KEY); S = t ? { ...fresh(), ...JSON.parse(t) } : fresh(); } catch { S = fresh(); }
  return S;
}
const save = () => AsyncStorage.setItem(KEY, JSON.stringify(S)).catch(() => {});

// live updates
const signInListeners = new Set();
const emitSignedIn = () => signInListeners.forEach((f) => f(S.signedIn));
const msgListeners = {}; const connListeners = new Set();
const emitConns = () => connListeners.forEach((f) => f());
function pushMsg(connId, m) {
  const c = S.conns[connId]; if (!c) return;
  const msg = { id: String(Date.now()) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), ...m };
  c.msgs.push(msg); save();
  (msgListeners[connId] || []).forEach((f) => f(msg));
  emitConns();
}
function openChat(connId) {
  const c = S.conns[connId];
  c.status = 'accepted'; c.acceptedAt = new Date().toISOString();
  pushMsg(connId, { system: true, body: 'You both said Interested. Chat is open.' });
}

// ---------- sign in ----------
export async function init() {
  await load();
  return { signedIn: S.signedIn, profileDone: !!S.me, needsPassword: !S.me && !S.username };
}
export function subscribeSignedIn(onChange) {
  signInListeners.add(onChange);
  load().then(() => { if (signInListeners.has(onChange)) onChange(S.signedIn); });
  return () => signInListeners.delete(onChange);
}
// newAccount: true for Sign up, false for Sign in. Demo mode has one account per device.
export async function sendEmailCode(email, { newAccount }) {
  await load(); await wait();
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('Enter a valid email address.');
  if (!newAccount && !S.me && !S.hasAccount) return { noAccount: true };
  S.loginEmail = e; S.phone = ''; S.signInCode = newCode(6); save();
  return { demoCode: S.signInCode };
}
export async function verifyEmailCode(email, code) {
  await load(); await wait();
  if (email.trim().toLowerCase() !== S.loginEmail || code !== S.signInCode) throw new Error('That code does not match. Use the demo code shown.');
  S.signedIn = true; S.hasAccount = true; save(); emitSignedIn();
}
export async function verifyWorkFromSignIn() {
  await load();
  const r = S.loginEmail ? companyFromEmail(S.loginEmail) : { ok: false };
  if (!r.ok) return { verified: false, company: '', waiting: false, domain: '' };
  S.verified = true; S.company = r.company; S.email = S.loginEmail; save();
  return { verified: true, company: r.company, waiting: false, domain: '' };
}
export async function sendWorkEmailCode(email) {
  await load(); await wait();
  const r = companyFromEmail(email);
  if (!r.ok) throw new Error(r.reason + (r.free ? '. Use your company email, or skip for now.' : '.'));
  S.email = email.trim().toLowerCase(); S.emailCode = newCode(4); save();
  return { demoCode: S.emailCode };
}
export async function verifyWorkEmailCode(email, code) {
  await load(); await wait();
  if (email.trim().toLowerCase() !== S.email || code !== S.emailCode) throw new Error('That code does not match. Use the demo code shown.');
  const r = companyFromEmail(email);
  S.verified = true; S.company = r.company;
  if (S.me) { S.me.verified = true; S.me.company = r.company; }
  save();
  return { verified: true, company: r.company, waiting: false, domain: '' };
}
export async function signInWithPassword(who, password) {
  await load(); await wait();
  const w = who.trim().toLowerCase();
  if (!S.password || S.password !== password || (w !== S.username && w !== S.loginEmail)) {
    throw new Error('That username and password do not match an account. Check the username too, or type your email there instead. Forgot either one? Sign in with an email code and we will show you your username.');
  }
  S.signedIn = true; save(); emitSignedIn();
}
export async function getAccount() { await load(); return { username: S.username || '' }; }
export async function saveAccount({ username, password }) {
  await load(); await wait();
  S.username = username; if (password) S.password = password; save();
}
export async function getVerification() { await load(); return { verified: S.verified, company: S.company }; }
export async function signOut() { await load(); S.signedIn = false; save(); emitSignedIn(); }

// ---------- your profile ----------
export async function getMe() { await load(); return S.me ? { emailAlerts: true, ...S.me, verified: S.verified, company: S.company, waitingDomain: '', hasPhone: !!S.phone } : null; }
export async function saveMe(p) {
  await load(); await wait();
  const first = !S.me;
  if (!first && p.gender !== S.me.gender) throw new Error('Gender cannot be changed after sign-up. Email us if it is wrong.');
  S.me = { ...blankProfile(), ...p, id: 'me', verified: S.verified, company: S.company };
  if (S.me.gender !== 0) S.me.womenOnly = false;
  if (S.me.housing !== 0) S.me.flat = null;
  if (first) seedIncoming();
  save();
}
// photo: a "data:image/jpeg;base64,..." picture from components/photo.js, or null to remove yours.
export async function setPhoto(photo) { await load(); await wait(); S.me.photo = photo; save(); }
// Only on this device: people you saved, and what you ticked on the moving checklist.
// Both return the new list of ids.
const flip = (list, id, on) => [...list.filter((x) => x !== id), ...(on ? [id] : [])];
export async function getSaved() { await load(); return S.saved || []; }
export async function setSaved(personId, on) { S.saved = flip(await getSaved(), personId, on); save(); return S.saved; }
export async function getTicks() { await load(); return S.ticks || []; }
export async function setTick(id, on) { S.ticks = flip(await getTicks(), id, on); save(); return S.ticks; }

export async function deleteAccount() { await AsyncStorage.removeItem(KEY); S = fresh(); emitSignedIn(); }

// Two sample people "send you a request" after you finish signing up, so you can try accepting.
function seedIncoming() {
  if (S.seeded) return;
  S.seeded = true;
  const ms = rankMatches(S.me, SAMPLES).filter((m) => !S.conns[m.id]);
  [ms[2], ms[5]].filter(Boolean).forEach((m) => {
    S.conns[m.id] = { id: m.id, status: 'incoming', mine: false, msgs: [], createdAt: new Date().toISOString() };
  });
}

// ---------- matches ----------
const visible = () => SAMPLES.filter((p) => !S.blocked.includes(p.id));
const me = () => ({ ...S.me, verified: S.verified, company: S.company });
const strip = (m) => ({ score: m.score, reasons: m.reasons, stretch: m.stretch, differ: m.differ, sims: m.sims });

// Invite tracking only counts real sign-ups.
export async function rememberInvite() {}
export async function claimInvite() {}
export async function getInvites() { return { code: '', joined: 0 }; }

// Real mode emails your best matches that you joined; demo mode has no one to tell.
export async function announceMe() {}

export async function getMatches() {
  await load(); await wait(150);
  if (!S.me) return { matches: [], hidden: false };
  if (S.me.status === 'hidden') return { matches: [], hidden: true };
  return { matches: rankMatches(me(), visible()).map((m) => ({ profile: byId(m.id), match: strip(m) })), hidden: false };
}
export async function getPerson(id) {
  await load();
  const p = byId(id);
  if (!p || S.blocked.includes(id) || !S.me) return null;
  return { profile: p, match: strip(match(me(), p)) };
}

// ---------- requests and chats ----------
export async function getConnections() {
  await load();
  if (!S.me) return [];
  return Object.values(S.conns)
    .filter((c) => !S.blocked.includes(c.id))
    .map((c) => {
      const p = byId(c.id);
      const last = c.msgs[c.msgs.length - 1];
      const fromThem = [...c.msgs].reverse().find((m) => !m.mine && !m.system);
      return { id: c.id, other: p, match: strip(match(me(), p)), status: c.status, mine: c.mine, createdAt: c.createdAt, acceptedAt: c.acceptedAt, movedIn: c.movedIn ?? null, lastMessage: last ? last.body : '',
        unread: !!fromThem && (!c.readAt || fromThem.at > c.readAt) };
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function sendInterest(personId) {
  await load();
  const existing = S.conns[personId];
  if (existing?.status === 'incoming') { openChat(personId); return { id: personId, status: 'accepted' }; }
  if (existing) return { id: personId, status: existing.status };
  S.conns[personId] = { id: personId, status: 'sent', mine: true, msgs: [], createdAt: new Date().toISOString() };
  save(); emitConns();
  // Most sample people accept after a moment, so you can try the chat.
  const m = match(me(), byId(personId));
  if (m.score >= 68 || personId.charCodeAt(personId.length - 1) % 3) {
    setTimeout(() => {
      const c = S.conns[personId]; if (!c || c.status !== 'sent') return;
      openChat(personId);
      pushMsg(personId, { mine: false, body: `Hi, I'm ${byId(personId).name}! Your profile looks like a good fit.` });
    }, 1800);
  }
  return { id: personId, status: 'sent' };
}
export async function respond(connId, accept) {
  await load();
  const c = S.conns[connId]; if (!c) throw new Error('Request not found');
  if (accept) openChat(connId); else { c.status = 'declined'; delete S.conns[connId]; save(); emitConns(); }
}
export async function getMessages(connId) { await load(); return [...(S.conns[connId]?.msgs || [])]; }
export async function sendMessage(connId, body) {
  await load();
  const c = S.conns[connId]; if (!c || c.status !== 'accepted') throw new Error('Chat not open');
  pushMsg(connId, { mine: true, body });
  const n = c.msgs.filter((m) => m.mine && !m.system).length - 1;
  if (n < REPLIES.length) setTimeout(() => pushMsg(connId, { mine: false, body: REPLIES[n] }), 1200);
}
export function subscribeMessages(connId, f) {
  (msgListeners[connId] ||= []).push(f);
  return () => { msgListeners[connId] = msgListeners[connId].filter((x) => x !== f); };
}
export function subscribeConnections(f) { connListeners.add(f); return () => connListeners.delete(f); }
export async function markRead(connId) {
  await load();
  const c = S.conns[connId]; if (!c) return;
  c.readAt = new Date().toISOString(); save(); emitConns();
}
export async function shareNumber(connId) {
  await load();
  if (!S.phone) throw new Error('You signed in with email, so there is no number to share. Type it in the chat if you want to.');
  pushMsg(connId, { mine: true, body: `My number is +91 ${S.phone}` });
}
export async function setMovedIn(connId, moved) { await load(); S.conns[connId].movedIn = moved; save(); emitConns(); }

// ---------- safety ----------
export async function hasReported(personId) { await load(); return S.reports.some((r) => r.personId === personId); }
export async function report(personId, reason) {
  if (await hasReported(personId)) throw new Error('You have already reported this person.');
  S.reports.push({ personId, reason, at: new Date().toISOString() }); save();
}
export async function block(personId) { await load(); if (!S.blocked.includes(personId)) S.blocked.push(personId); save(); emitConns(); }
export async function unblock(personId) { await load(); S.blocked = S.blocked.filter((id) => id !== personId); save(); emitConns(); }
// People you blocked, newest first: [{ id, name }]
export async function getBlocked() { await load(); return [...S.blocked].reverse().map(byId).filter(Boolean).map(({ id, name }) => ({ id, name })); }

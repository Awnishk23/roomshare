// Words and checks for the chat's "Plan a meeting" helper. No React here, so it can be tested.
export const KINDS = ['Video call', 'Meet in public', 'See a flat'];
export const HOURS = [9, 11, 13, 15, 17, 19, 21];
export const hourText = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

const ASK = ['do a video call', 'meet', 'see the flat together'];
const TELL = ['a video call with', 'meeting', 'seeing a flat with'];
const day = (date) => new Date(date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const when = (m) => `on ${day(m.date)} at ${hourText(m.hour)}`;
const where = (m) => m.place.trim();

// m: { kind, date: 'YYYY-MM-DD', hour, place }. Returns what is missing, or ''.
export function meetingError(m, now = new Date()) {
  const at = new Date(`${m.date}T${String(m.hour).padStart(2, '0')}:00:00`);
  if (at <= now) return 'That time has already passed. Pick a later one.';
  if (m.kind !== 0 && !where(m)) return 'Add the place, so you both know where to go.';
  return '';
}

export function meetingText(m) {
  return `Shall we ${ASK[m.kind]} ${when(m)}?${where(m) ? `\n${m.kind === 0 ? 'Call on' : 'Place'}: ${where(m)}` : ''}\nIf that time does not suit you, tell me what does.`;
}

// For a friend or family member, so someone knows where you are.
export function friendText(m, name) {
  return `For safety: I plan to be ${TELL[m.kind]} ${name}, who I met on Roomshare, ${when(m)}.${where(m) ? ` ${m.kind === 0 ? 'Call on' : 'Place'}: ${where(m)}.` : ''} Please check on me afterwards.`;
}

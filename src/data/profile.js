// The empty profile a new person starts from, and checks used by the sign-up screens.
import { QUESTIONS } from '../lib/engine';

export const today = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n, from = today()) => { const d = new Date(from); d.setDate(d.getDate() + n); return d; };
export const fmtDate = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'date not set');

export function blankProfile(id = 'me') {
  const a = { bedtime: 1, work: 1, clean: 1, chores: 0, diet: 0, nonveg: 1, cooking: 1, smoking: 0, drinking: 1, guests: 1, vibe: 1, pets: 1 };
  const imp = {}; QUESTIONS.forEach((q) => (imp[q.k] = 1));
  return {
    id, name: '', gender: 0, genderPref: 1, age: 0, hometown: 'Karnataka', langs: ['English'], company: '', role: '',
    verified: false, city: 'Bengaluru', budget: 1, areas: [], moveIn: iso(addDays(21)), housing: 1, womenOnly: false,
    a, imp, bio: '', interests: [], status: 'active',
  };
}

export function basicsError(p) {
  if (!p.name.trim()) return 'Add your first name.';
  if (!p.areas.length) return 'Pick at least one area.';
  if (!p.moveIn) return 'Pick a move-in date.';
  return '';
}

export const isEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());
export const isIndianMobile = (n) => /^[6-9]\d{9}$/.test(n);

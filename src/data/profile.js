// The empty profile a new person starts from, and checks used by the sign-up screens.
import { QUESTIONS } from '../lib/engine';
import { nameOk } from '../lib/name';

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

export const FLAT_BHK = ['1 BHK', '2 BHK', '3 BHK', '4+ BHK'];
export const FURNISHING = ['Unfurnished', 'Semi-furnished', 'Fully furnished'];
export const blankFlat = () => ({ bhk: 1, rent: 0, deposit: 0, furnished: 1, note: '' });
const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');
// "2 BHK · room ₹14,000 a month · deposit ₹50,000 · Semi-furnished"
export function flatLine(f) {
  if (!f) return '';
  return [FLAT_BHK[f.bhk], `room ${rupees(f.rent)} a month`, f.deposit ? `deposit ${rupees(f.deposit)}` : 'no deposit', FURNISHING[f.furnished]].join(' · ');
}

export function basicsError(p) {
  if (!p.name.trim()) return 'Add your first name.';
  if (!nameOk(p.name.trim())) return 'Use only letters in your first name, no numbers or symbols.';
  if (!p.areas.length) return 'Pick at least one area.';
  if (!p.moveIn) return 'Pick a move-in date.';
  if (p.housing === 0 && !(p.flat?.rent >= 1000 && p.flat?.rent <= 300000)) return 'Add the monthly rent for the room you are offering.';
  return '';
}

export const isEmail = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());

/* Sample people for demo mode only. Seeded, so everyone who tries the demo in
   the same city sees the same 44 people. Real mode never uses this file. */
import { QUESTIONS, LANGS, INTERESTS, HOMETOWNS, ANY_AREA, areasIn, nearbyTo } from '../lib/engine';

const FLAT_NOTES = ['Balcony, power backup and a cook who comes daily.', 'Five minutes walk to the metro.', 'Gated society with a gym and pool.', 'Room has an attached bathroom.', 'Quiet lane, good water supply, WiFi included in rent.', ''];

export function samples(today, city) {
  let s = 20261220;
  const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const wpick = (ws) => { let x = rnd() * ws.reduce((p, c) => p + c, 0); for (let i = 0; i < ws.length; i++) { x -= ws[i]; if (x < 0) return i; } return ws.length - 1; };
  const W = ['Riya', 'Ananya', 'Sneha', 'Priya', 'Kavya', 'Meera', 'Ishita', 'Pooja', 'Divya', 'Aditi', 'Nandini', 'Shruti', 'Tanvi', 'Lakshmi', 'Fatima', 'Sana', 'Neha', 'Aishwarya', 'Rhea', 'Simran'];
  const M = ['Arjun', 'Rahul', 'Karthik', 'Vikram', 'Rohan', 'Aditya', 'Siddharth', 'Nikhil', 'Pranav', 'Imran', 'Harsh', 'Varun', 'Abhishek', 'Manoj', 'Sai', 'Aman', 'Kunal', 'Deepak', 'Rakesh', 'Yash'];
  const CO = ['Northwind Tech', 'Bluepeak Labs', 'Kestrel Systems', 'Tanager Analytics', 'Orbitline', 'Saffron Software', 'Lumen Fintech', 'Cobalt Cloud'];
  const ROLES = ['Software engineer', 'Data analyst', 'Product designer', 'QA engineer', 'Business analyst', 'Product manager', 'Consultant', 'DevOps engineer', 'Associate', 'Support engineer'];
  const BIOS = [
    'Just moved for work. I keep a tidy kitchen and like quiet weeknights.',
    'Weekend trekker, weekday early riser. Looking for someone easy-going.',
    'I cook most days and happy to share meals. Big on splitting chores fairly.',
    'Hybrid worker, so I value a calm home on WFH days.',
    'New to the city and keen to explore cafes on weekends.',
    'Fairly social, but I respect quiet hours. Love board game nights.',
    'Gym in the morning, Netflix at night. Clean and organised.',
    'Moving from my hometown for my first job. Open and friendly.'
  ];
  const out = [];
  const keys = areasIn(city);
  for (let i = 0; i < 44; i++) {
    const gender = i % 2 === 0 ? 0 : 1;
    const name = (gender === 0 ? W : M)[Math.floor(i / 2) % 20];
    const home = keys.length ? pick(keys) : ANY_AREA; // small cities have no area list
    const areas = [home];
    if (keys.length) {
      if (rnd() < 0.7) areas.push(pick(nearbyTo(city, home)));
      if (rnd() < 0.3) { const x = pick(keys); if (!areas.includes(x)) areas.push(x); }
    }
    const verified = rnd() > 0.18;
    const company = verified ? CO[Math.floor(rnd() * CO.length)] : '';
    const diet = wpick([38, 14, 44, 4]);
    const a = {
      bedtime: wpick([20, 55, 25]), work: wpick([25, 50, 15, 10]), clean: wpick([35, 50, 15]), chores: wpick([50, 35, 15]),
      diet, nonveg: diet === 2 ? 0 : wpick([35, 40, 25]), cooking: wpick([30, 45, 25]),
      smoking: wpick([75, 18, 7]), drinking: wpick([35, 50, 15]), guests: wpick([40, 45, 15]), vibe: wpick([35, 50, 15]), pets: wpick([10, 50, 40])
    };
    const imp = {};
    for (const q of QUESTIONS) imp[q.k] = wpick([28, 62, 10]);
    const langs = ['English'];
    const l2 = pick(LANGS.slice(1)); langs.push(l2);
    if (rnd() < 0.35) { const l3 = pick(LANGS.slice(1)); if (!langs.includes(l3)) langs.push(l3); }
    const ints = [];
    while (ints.length < 3) { const x = pick(INTERESTS); if (!ints.includes(x)) ints.push(x); }
    const housing = wpick([30, 35, 35]);
    const bhk = wpick([20, 55, 25, 0]);
    const flat = housing === 0 ? {
      bhk, rent: [9000, 12000, 15000, 18000, 22000][Math.floor(rnd() * 5)] + bhk * 1000,
      deposit: [0, 30000, 50000, 75000][Math.floor(rnd() * 4)], furnished: wpick([15, 55, 30]),
      note: pick(FLAT_NOTES),
    } : null;
    const mv = new Date(today); mv.setDate(mv.getDate() + Math.floor(rnd() * 55) - 5);
    out.push({
      id: 's' + i, sample: true, name, gender, genderPref: rnd() < 0.55 ? 0 : 1, age: wpick([35, 35, 20, 10]),
      hometown: pick(HOMETOWNS), langs, company, role: pick(ROLES), verified, city,
      budget: wpick([25, 40, 25, 10]), areas, moveIn: mv.toISOString().slice(0, 10), housing, flat,
      womenOnly: gender === 0 && rnd() < 0.25, a, imp, bio: pick(BIOS), interests: ints
    });
  }
  return out;
}

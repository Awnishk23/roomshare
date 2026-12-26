// Filters and sorting on the Matches tab. No React here, so it can be tested.
// Everything used here is already shown on people's profiles.

export const NO_FILTERS = { sort: 'best', saved: false, min: 0, area: '', housing: -1, budget: -1, days: 0, food: -1, gender: -1, only: [] };

export const SORTS = [{ label: 'Best match', value: 'best' }, { label: 'Closest to my move-in date', value: 'date' }, { label: 'Lowest price range', value: 'price' }];
export const MOVE_IN = [{ label: 'Any time', value: 0 }, { label: 'Within 1 week of mine', value: 7 }, { label: 'Within 2 weeks of mine', value: 14 }];
export const FOOD = [{ label: 'Any food', value: -1 }, { label: 'Vegetarian or vegan', value: 0 }, { label: 'Eggetarian', value: 1 }, { label: 'Non-vegetarian', value: 2 }];
export const ONLY = [{ label: 'Work email verified', value: 'verified' }, { label: 'Never smokes', value: 'noSmoke' }, { label: 'Never drinks', value: 'noDrink' }];

const DIETS = [[0, 3], [1], [2]]; // answers to the diet question behind each FOOD choice
const CHECKS = { verified: (p) => p.verified, noSmoke: (p) => p.a.smoking === 0, noDrink: (p) => p.a.drinking === 0 };
const DAY = 86400000;
const daysApart = (p, me) => Math.round(Math.abs(new Date(p.moveIn) - new Date(me.moveIn)) / DAY);

// How many filters are switched on. Sorting and the Saved list are not filters.
export function countFilters(f) {
  return Object.keys(NO_FILTERS).filter((k) => !['sort', 'saved', 'only'].includes(k) && f[k] !== NO_FILTERS[k]).length + f.only.length;
}

// list: [{ profile, match }], best first. saved: ids of people you saved.
export function filterMatches(list, f, me, saved = []) {
  const out = list.filter(({ profile: p, match: m }) => m.score >= f.min
    && (!f.saved || saved.includes(p.id))
    && (!f.area || p.areas.includes(f.area))
    && (f.housing < 0 || p.housing === f.housing)
    && (f.budget < 0 || p.budget === f.budget)
    && (!f.days || daysApart(p, me) <= f.days)
    && (f.food < 0 || DIETS[f.food].includes(p.a.diet))
    && (f.gender < 0 || p.gender === f.gender)
    && f.only.every((k) => CHECKS[k](p)));
  // Sorting keeps the best match first among equals.
  if (f.sort === 'date') out.sort((x, y) => daysApart(x.profile, me) - daysApart(y.profile, me));
  if (f.sort === 'price') out.sort((x, y) => x.profile.budget - y.profile.budget);
  return out;
}

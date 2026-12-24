// Search box on the Matches tab. It only looks through the matches you can already
// see, so people hidden by blocks or the matching rules never show up.

// Lower case, accents removed, split into words: "Priya (test)" -> ["priya", "test"]
const words = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '')
  .split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

// What you can search by: only things shown on the match card. A company is shown
// (as the verified badge) only once it is verified.
const searchable = (p) => words([p.name, p.role, p.verified ? p.company : '', ...(p.areas || [])].join(' '));

// Keeps the matches where every word typed starts a word on the card, so
// "hsr des" finds a designer in HSR Layout. Order (best first) stays the same.
export function searchMatches(list, text) {
  const typed = words(text);
  if (!typed.length) return list;
  return list.filter(({ profile }) => {
    const have = searchable(profile);
    return typed.every((t) => have.some((w) => w.startsWith(t)));
  });
}

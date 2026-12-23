// Sign-up step 3: name, background and logistics (budget, areas, move-in date).
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, H2, Hint, Field, Button, Err, Label, Chips, Picker, DateStepper, VerifiedBadge, s as ui } from '../../components/ui';
import { AGES, GENDERS, HOMETOWNS, LANGS, BUDGETS, HOUSING, STATES, CITIES_BY_STATE, stateOf, areasIn, ANY_AREA } from '../../lib/engine';
import { basicsError, iso, today, FLAT_BHK, FURNISHING, blankFlat } from '../../data/profile';
import { useApp } from '../../state';

export default function Basics() {
  const { draft: p, updateDraft: set, editing } = useApp();
  const [error, setError] = useState('');
  const [state, setState] = useState(stateOf(p.city)); // only used to shorten the city list
  const cities = CITIES_BY_STATE[state] || [];
  const areas = areasIn(p.city);

  // Areas belong to a city, so a new city starts with none picked. Cities without
  // an area list use the whole city.
  function pickCity(city) {
    if (city !== p.city) set({ city, areas: city && !areasIn(city).length ? [ANY_AREA] : [] });
  }
  function pickState(v) {
    if (v === state) return;
    setState(v);
    const only = CITIES_BY_STATE[v];
    pickCity(only.length === 1 ? only[0] : '');
  }
  // "Any area" and named areas switch each other off.
  function pickAreas(v) {
    const any = v.includes(ANY_AREA) && !p.areas.includes(ANY_AREA);
    set({ areas: any ? [ANY_AREA] : v.filter((a) => a !== ANY_AREA) });
  }

  function next() {
    const e = basicsError(p);
    if (e) return setError(e);
    if (p.gender !== 0 && p.womenOnly) set({ womenOnly: false });
    router.push(editing ? '/onboarding/preview' : '/onboarding/questions');
  }

  return (
    <Screen>
      {editing ? null : <Hint>Step 3 of 4</Hint>}
      <H2>The basics</H2>
      <View style={{ marginTop: 4 }}><VerifiedBadge p={p} /></View>
      {!p.verified ? <Hint style={{ marginTop: 6 }}>You can verify your work email later from the Me tab.</Hint> : null}

      <Field label="First name" value={p.name} onChangeText={(t) => set({ name: t.slice(0, 40) })} autoComplete="given-name" textContentType="givenName" />
      <Field label="Role" value={p.role} onChangeText={(t) => set({ role: t.slice(0, 60) })} placeholder="Software engineer" />

      <Label>Gender</Label>
      <Chips options={GENDERS} value={p.gender} onChange={(v) => set({ gender: v })} />
      <Label>Age</Label>
      <Chips options={AGES} value={p.age} onChange={(v) => set({ age: v })} />
      <Picker label="Hometown (state)" options={HOMETOWNS} placeholder="Choose your home state" value={p.hometown} onChange={(v) => set({ hometown: v })} />
      <Label>Languages you speak</Label>
      <Chips multi options={LANGS.map((l) => ({ label: l, value: l }))} value={p.langs} onChange={(v) => set({ langs: v.length ? v : ['English'] })} />
      <Label>Roommate gender</Label>
      <Chips options={['Same gender only', 'Any']} value={p.genderPref} onChange={(v) => set({ genderPref: v })} />

      <Picker label="State you are moving to" options={STATES} placeholder="Choose a state" value={state} onChange={pickState} />
      {state ? <Picker label="City" options={cities} placeholder="Choose a city" value={p.city} onChange={pickCity} /> : null}
      <Hint style={{ marginTop: 4 }}>You match with people looking in the same city. If yours is not listed, pick the nearest one.</Hint>
      <Label>Budget for your share of rent</Label>
      <Chips options={BUDGETS} value={p.budget} onChange={(v) => set({ budget: v })} />
      {areas.length ? <>
        <Label>Preferred areas in {p.city} (up to 3)</Label>
        <Chips multi max={3} options={[ANY_AREA, ...areas].map((a) => ({ label: a, value: a }))} value={p.areas} onChange={pickAreas} />
      </> : null}
      <Label>Move-in date</Label>
      <DateStepper value={p.moveIn} min={iso(today())} onChange={(v) => set({ moveIn: v })} />
      <Label>Do you have a flat already?</Label>
      <Chips options={HOUSING} value={p.housing} onChange={(v) => set({ housing: v, flat: v === 0 ? (p.flat || blankFlat()) : p.flat })} />
      {p.housing === 0 ? <FlatFields flat={p.flat || blankFlat()} onChange={(f) => set({ flat: { ...(p.flat || blankFlat()), ...f } })} /> : null}

      <Err>{error}</Err>
      <View style={ui.row}><Button title={editing ? 'Review changes' : 'Continue to questions'} onPress={next} /></View>
    </Screen>
  );
}

// "I have a flat": details of the room on offer, shown on your profile.
function FlatFields({ flat, onChange }) {
  const num = (t) => Number(t.replace(/\D/g, '').slice(0, 7)) || 0;
  return (
    <View style={{ marginTop: 8 }}>
      <Hint>Tell people about the room you are offering. It shows on your profile.</Hint>
      <Label>Flat size</Label>
      <Chips options={FLAT_BHK} value={flat.bhk} onChange={(v) => onChange({ bhk: v })} />
      <Field label="Rent for the room (₹ a month)" value={flat.rent ? String(flat.rent) : ''} onChangeText={(t) => onChange({ rent: num(t) })}
        keyboardType="number-pad" placeholder="15000" />
      <Field label="Deposit (₹, 0 if none)" value={flat.deposit ? String(flat.deposit) : ''} onChangeText={(t) => onChange({ deposit: num(t) })}
        keyboardType="number-pad" placeholder="50000" />
      <Label>Furnishing</Label>
      <Chips options={FURNISHING} value={flat.furnished} onChange={(v) => onChange({ furnished: v })} />
      <Field label="Anything else? (optional)" value={flat.note} onChangeText={(t) => onChange({ note: t.slice(0, 200) })}
        placeholder="Near the metro, balcony, cook comes daily" />
    </View>
  );
}

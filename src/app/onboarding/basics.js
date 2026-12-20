// Sign-up step 3: name, background and logistics (budget, areas, move-in date).
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, H2, Hint, Field, Button, Err, Label, Chips, DateStepper, VerifiedBadge, s as ui } from '../../components/ui';
import { AGES, GENDERS, HOMETOWNS, LANGS, BUDGETS, AREAS, HOUSING } from '../../lib/engine';
import { basicsError, iso, today } from '../../data/profile';
import { useApp } from '../../state';

export default function Basics() {
  const { draft: p, updateDraft: set, editing } = useApp();
  const [error, setError] = useState('');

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
      <Label>Hometown (state)</Label>
      <Chips options={HOMETOWNS.map((h) => ({ label: h, value: h }))} value={p.hometown} onChange={(v) => set({ hometown: v })} />
      <Label>Languages you speak</Label>
      <Chips multi options={LANGS.map((l) => ({ label: l, value: l }))} value={p.langs} onChange={(v) => set({ langs: v.length ? v : ['English'] })} />
      <Label>Roommate gender</Label>
      <Chips options={['Same gender only', 'Any']} value={p.genderPref} onChange={(v) => set({ genderPref: v })} />

      <Label>City</Label>
      <Chips options={[{ label: 'Bengaluru', value: 'Bengaluru' }]} value={p.city} onChange={() => {}} />
      <Hint style={{ marginTop: 4 }}>Launching in Bengaluru first.</Hint>
      <Label>Budget for your share of rent</Label>
      <Chips options={BUDGETS} value={p.budget} onChange={(v) => set({ budget: v })} />
      <Label>Preferred areas or tech park (up to 3)</Label>
      <Chips multi max={3} options={Object.keys(AREAS).map((a) => ({ label: a, value: a }))} value={p.areas} onChange={(v) => set({ areas: v })} />
      <Label>Move-in date</Label>
      <DateStepper value={p.moveIn} min={iso(today())} onChange={(v) => set({ moveIn: v })} />
      <Label>Do you have a flat already?</Label>
      <Chips options={HOUSING} value={p.housing} onChange={(v) => set({ housing: v })} />

      <Err>{error}</Err>
      <View style={ui.row}><Button title={editing ? 'Review changes' : 'Continue to questions'} onPress={next} /></View>
    </Screen>
  );
}

// Sign-up step 3: name, background and logistics (budget, areas, move-in date).
import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Screen, Hint, Field, Button, Err, Avatar, Label, Chips, DateStepper, VerifiedBadge, Card, PageHeading, SectionHeading, StepProgress, s as ui } from '../../components/ui';
import { C, useWide } from '../../theme';
import { PhotoButtons } from '../../components/photo';
import { CONTACT_EMAIL } from '../../components/legal';
import { AGES, GENDERS, HOMETOWNS, LANGS, BUDGETS, AREAS, HOUSING } from '../../lib/engine';
import { basicsError, iso, today, FLAT_BHK, FURNISHING, blankFlat } from '../../data/profile';
import { useApp } from '../../state';

export default function Basics() {
  const { draft: p, updateDraft: set, editing } = useApp();
  const [error, setError] = useState('');
  const wide = useWide();

  function next() {
    const e = basicsError(p);
    if (e) return setError(e);
    if (p.gender !== 0 && p.womenOnly) set({ womenOnly: false });
    router.push(editing ? '/onboarding/preview' : '/onboarding/questions');
  }

  return (
    <Screen art={!editing} width={640}>
      {editing ? null : <><StepProgress step={3} /><Hint>Step 3 of 4</Hint></>}
      <PageHeading title="The basics" icon="user" color={C.sun} />
      <View style={{ marginBottom: 16 }}><VerifiedBadge p={p} />
        {!p.verified ? <Hint style={{ marginTop: 6 }}>You can verify your work email later from the Me tab.</Hint> : null}
      </View>
      {editing ? null : (
        <Card style={{ backgroundColor: C.accSoft }}>
          <Label style={{ marginTop: 0 }}>Profile picture (optional)</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar p={p} size={72} />
            <View style={{ flex: 1, minWidth: 0 }}><PhotoButtons photo={p.photo} onChange={(photo) => set({ photo })} /></View>
          </View>
          <Hint style={{ marginTop: 6 }}>Other members will see it. You can change or remove it any time.</Hint>
        </Card>
      )}
      <View style={wide && { flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>
        <Card style={wide && { flex: 1, minWidth: 0 }}>
          <SectionHeading title="About you" icon="user" style={{ marginTop: 0 }} />
          <Field label="First name" value={p.name} onChangeText={(t) => set({ name: t.slice(0, 40) })} autoComplete="given-name" textContentType="givenName" />
          <Field label="Role" value={p.role} onChangeText={(t) => set({ role: t.slice(0, 60) })} placeholder="Software engineer" />
          <Label>Gender</Label>
          {editing
            ? <Hint>{GENDERS[p.gender]}. This cannot be changed after sign-up, because women-only mode depends on it. Email {CONTACT_EMAIL} if it is wrong.</Hint>
            : <><Chips options={GENDERS} value={p.gender} onChange={(v) => set({ gender: v })} /><Hint style={{ marginTop: 4 }}>You cannot change this later.</Hint></>}
          <Label>Age</Label>
          <Chips options={AGES} value={p.age} onChange={(v) => set({ age: v })} />
          <Label>Hometown (state)</Label>
          <Chips options={HOMETOWNS.map((h) => ({ label: h, value: h }))} value={p.hometown} onChange={(v) => set({ hometown: v })} />
          <Label>Languages you speak</Label>
          <Chips multi options={LANGS.map((l) => ({ label: l, value: l }))} value={p.langs} onChange={(v) => set({ langs: v.length ? v : ['English'] })} />
          <Label>Roommate gender</Label>
          <Chips options={['Same gender only', 'Any']} value={p.genderPref} onChange={(v) => set({ genderPref: v })} />
        </Card>
        <Card style={wide && { flex: 1, minWidth: 0 }}>
          <SectionHeading title="Your home" icon="home" style={{ marginTop: 0 }} />
          <Label style={{ marginTop: 0 }}>City</Label>
          <Chips options={[{ label: 'Bengaluru', value: 'Bengaluru' }]} value={p.city} onChange={() => {}} />
          <Hint style={{ marginTop: 4 }}>Launching in Bengaluru first.</Hint>
          <Label>Budget for your share of rent</Label>
          <Chips options={BUDGETS} value={p.budget} onChange={(v) => set({ budget: v })} />
          <Label>Preferred areas or tech park (up to 3)</Label>
          <Chips multi max={3} options={Object.keys(AREAS).map((a) => ({ label: a, value: a }))} value={p.areas} onChange={(v) => set({ areas: v })} />
          <Label>Move-in date</Label>
          <DateStepper value={p.moveIn} min={iso(today())} onChange={(v) => set({ moveIn: v })} />
          <Label>Do you have a flat already?</Label>
          <Chips options={HOUSING} value={p.housing} onChange={(v) => set({ housing: v, flat: v === 0 ? (p.flat || blankFlat()) : p.flat })} />
          {p.housing === 0 ? <FlatFields flat={p.flat || blankFlat()} onChange={(f) => set({ flat: { ...(p.flat || blankFlat()), ...f } })} /> : null}
        </Card>
      </View>
      <Err>{error}</Err>
      <View style={ui.row}><Button kind="accent" title={editing ? 'Review changes' : 'Continue to questions'} onPress={next} /></View>
    </Screen>
  );
}

// "I have a flat": details of the room on offer, shown on your profile.
function FlatFields({ flat, onChange }) {
  const num = (t) => Number(t.replace(/\D/g, '').slice(0, 7)) || 0;
  return (
    <Card style={{ marginTop: 14, backgroundColor: C.soft }}>
      <SectionHeading title="Room details" icon="sofa" style={{ marginTop: 0 }} />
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
    </Card>
  );
}

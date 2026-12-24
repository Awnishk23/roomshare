// Sign-up step 4: bio, interests and the 12 lifestyle questions in 6 short steps.
import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { H2, Hint, Field, Button, Err, Label, Chips, Segmented, Progress, s as ui } from '../../components/ui';
import { QUESTIONS, IMPORTANCE, INTERESTS } from '../../lib/engine';
import { useApp } from '../../state';
import { C, useWide } from '../../theme';

const STEPS = ['About you', 'Daily rhythm', 'Home', 'Food', 'Habits', 'Social'];

export default function Questions() {
  const { draft: p, updateDraft: set, editing } = useApp();
  const [step, setStep] = useState(0);
  const wide = useWide();
  const [error, setError] = useState('');
  const scroller = useRef(null);
  const go = (n) => { setStep(n); setError(''); scroller.current?.scrollTo({ y: 0, animated: false }); };

  function next() {
    if (step === 0 && p.interests.length < 3) return setError('Pick 3 interests.');
    if (step < STEPS.length - 1) go(step + 1);
    else router.push('/onboarding/preview');
  }

  const group = STEPS[step];
  return (
    <SafeAreaView style={[ui.screen, !wide && { backgroundColor: C.bg }]} edges={['bottom']}>
        <ScrollView ref={scroller} contentContainerStyle={[ui.pad, ui.center, { maxWidth: 720 }, wide && { paddingTop: 32 }]} keyboardShouldPersistTaps="handled">
          <View style={wide && [ui.card, { padding: 32 }]}>
          <Hint>{editing ? '' : 'Step 4 of 4 · '}{group} ({step + 1} of {STEPS.length})</Hint>
          <Progress value={(step + 1) / STEPS.length} />
          <H2>{group}</H2>
          {step === 0 ? (
            <>
              <Field label="Short bio" value={p.bio} onChangeText={(t) => set({ bio: t.slice(0, 240) })} multiline
                placeholder="What is a normal weekday like for you?" hint={`${p.bio.length} of 240 characters`} />
              <Label>Pick 3 interests</Label>
              <Chips multi max={3} options={INTERESTS.map((i) => ({ label: i, value: i }))} value={p.interests} onChange={(v) => set({ interests: v })} />
            </>
          ) : (
            <>
              <Hint>For each question, say how much it matters. A dealbreaker hides anyone whose answer doesn't fit.{group === 'Habits' ? ' Smoking is the exception: those people still show, with a much lower score.' : ''}</Hint>
              {QUESTIONS.filter((q) => q.g === group).map((q) => (
                <View key={q.k} style={{ paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
                  <Text style={{ fontWeight: '700', fontSize: 16, color: C.ink, marginBottom: 8 }}>{q.t}</Text>
                  <Chips options={q.o} value={p.a[q.k]} onChange={(v) => set((d) => ({ a: { ...d.a, [q.k]: v } }))} />
                  <Segmented options={IMPORTANCE} value={p.imp[q.k]} dangerIndex={2} onChange={(v) => set((d) => ({ imp: { ...d.imp, [q.k]: v } }))} />
                </View>
              ))}
            </>
          )}
          <Err>{error}</Err>
          <View style={ui.row}>
            {step > 0 ? <Button kind="ghost" title="Back" onPress={() => go(step - 1)} /> : null}
            <Button kind="accent" title={step === STEPS.length - 1 ? 'See my profile' : 'Next'} onPress={next} />
          </View>
          </View>
        </ScrollView>
    </SafeAreaView>
  );
}

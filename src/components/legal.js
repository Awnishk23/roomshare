// Plain-language legal pages (privacy, terms, deleting your data).
// Shown on the website too, because the Play Store needs public links to them.
import { Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Screen, H2, H3, P, Hint } from './ui';
import { C } from '../theme';

export const CONTACT_EMAIL = 'awnish007007@gmail.com';
export const UPDATED = '20 December 2026';

export function LegalPage({ title, intro, sections }) {
  return (
    <Screen>
      <H2>{title}</H2>
      <Hint style={{ marginBottom: 8 }}>Last updated {UPDATED}</Hint>
      {intro ? <P>{intro}</P> : null}
      {sections.map(([heading, ...lines]) => (
        <View key={heading} style={{ marginTop: 14 }}>
          <H3>{heading}</H3>
          {lines.map((l, i) => <P key={i} style={{ marginBottom: 6 }}>{l}</P>)}
        </View>
      ))}
      <P style={{ marginTop: 18 }}>Questions? Email us at <Text style={{ fontWeight: '700' }}>{CONTACT_EMAIL}</Text>.</P>
    </Screen>
  );
}

// Small row of links for the bottom of the welcome screen and the Me tab.
export function LegalLinks() {
  const link = { color: C.ink, textDecorationLine: 'underline', fontSize: 14 };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 16 }}>
      <Link href="/privacy" style={link}>Privacy policy</Link>
      <Link href="/terms" style={link}>Terms</Link>
      <Link href="/delete-data" style={link}>Delete my data</Link>
    </View>
  );
}

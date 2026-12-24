// Plain-language legal pages (privacy, terms, deleting your data).
// Shown on the website too, because the Play Store needs public links to them.
import { Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Screen, PageHeading, SectionHeading, P, Hint, Card } from './ui';
import { C } from '../theme';

export const CONTACT_EMAIL = 'awnish007007@gmail.com';
export const UPDATED = '24 December 2026';

export function LegalPage({ title, intro, sections }) {
  return (
    <Screen width={860}>
      <PageHeading title={title} icon="lock" color={C.accSoft} intro={intro} />
      <Hint style={{ marginBottom: 16 }}>Last updated {UPDATED}</Hint>
      {sections.map(([heading, ...lines], index) => (
        <Card key={heading} style={{ marginBottom: 12, backgroundColor: index % 2 ? C.bg : C.page }}>
          <SectionHeading title={heading} icon={index % 2 ? 'list' : 'shield'} style={{ marginTop: 0 }} />
          {lines.map((l, i) => <P key={i} style={{ marginBottom: 6 }}>{l}</P>)}
        </Card>
      ))}
      <Card style={{ backgroundColor: C.soft }}><P>Questions? Email us at <Text style={{ fontWeight: '700' }}>{CONTACT_EMAIL}</Text>.</P></Card>
    </Screen>
  );
}

// Small row of links for the bottom of the welcome screen and the Me tab.
export function LegalLinks() {
  const link = { color: C.ink, textDecorationLine: 'underline', fontSize: 15 };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
      <Link href="/privacy" style={link}>Privacy policy</Link>
      <Link href="/terms" style={link}>Terms</Link>
      <Link href="/delete-data" style={link}>Delete my data</Link>
    </View>
  );
}

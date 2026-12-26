import { useEffect } from 'react';
import { Redirect, Stack, useGlobalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../state';
import { api } from '../data';
import { C, useWide } from '../theme';
import { DemoTag, StackHeader } from '../components/nav';
import { Loading } from '../components/ui';

// If a screen ever crashes, show a friendly page instead of a blank one.
// On the web this is most often an old page open while a new version went live,
// so reloading fixes it.
export function ErrorBoundary({ retry }) {
  const reload = () => (Platform.OS === 'web' ? window.location.reload() : retry());
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 16, color: C.ink, textAlign: 'center', maxWidth: 360 }}>
        Roomshare may have just been updated. Tap below to reload. You will stay signed in.
      </Text>
      <Pressable accessibilityRole="button" onPress={reload}
        style={{ backgroundColor: C.ink, borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12, marginTop: 8 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Reload</Text>
      </Pressable>
    </View>
  );
}

// Screens anyone can open. Every other screen needs you to be signed in: opening
// one from a shared link, or after your sign-in ran out, takes you to the first
// page, where you can sign up or sign in.
const PUBLIC = new Set(['index', 'welcome', 'sign-in', 'email-code', 'onboarding/email', 'privacy', 'terms', 'delete-data', '+not-found', '_sitemap']);

function SignedInOnly({ children }) {
  const { signedIn } = useApp();
  if (signedIn === null) return <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}><Loading /></View>;
  return signedIn ? children : <Redirect href="/welcome" />;
}
const screenLayout = ({ route, children }) => (PUBLIC.has(route.name) ? children : <SignedInOnly>{children}</SignedInOnly>);

export default function RootLayout() {
  // Opened from a friend's invite link (?ref=CODE)? Remember it for sign-up.
  const { ref } = useGlobalSearchParams();
  useEffect(() => { if (typeof ref === 'string') api.rememberInvite(ref); }, [ref]);

  const wide = useWide();

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack
          screenLayout={screenLayout}
          screenOptions={{
            ...(wide && { header: (props) => <StackHeader {...props} /> }),
            headerStyle: { backgroundColor: C.bg },
            headerTintColor: C.ink,
            headerTitleStyle: { fontWeight: '800' },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerRight: () => <DemoTag style={{ marginRight: 12 }} />,
            contentStyle: { backgroundColor: C.page },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
          <Stack.Screen name="email-code" options={{ title: 'Email code' }} />
          <Stack.Screen name="onboarding/email" options={{ title: 'Sign up' }} />
          <Stack.Screen name="onboarding/password" options={{ title: 'Username and password' }} />
          <Stack.Screen name="onboarding/work-email" options={{ title: 'Work email' }} />
          <Stack.Screen name="onboarding/basics" options={{ title: 'The basics' }} />
          <Stack.Screen name="onboarding/questions" options={{ title: 'Your lifestyle' }} />
          <Stack.Screen name="onboarding/preview" options={{ title: 'Your profile' }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="person/[id]" options={{ title: 'Profile' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
          <Stack.Screen name="move-in/[id]" options={{ title: 'Move-in check', presentation: 'modal' }} />
          <Stack.Screen name="checklist" options={{ title: 'Moving checklist' }} />
          <Stack.Screen name="blocked" options={{ title: 'Blocked people' }} />
          <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
          <Stack.Screen name="terms" options={{ title: 'Terms' }} />
          <Stack.Screen name="delete-data" options={{ title: 'Delete my data' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}

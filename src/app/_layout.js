import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../state';
import { IS_DEMO } from '../data';
import { C } from '../theme';

function DemoTag() {
  if (!IS_DEMO) return null;
  return (
    <View style={{ backgroundColor: C.ink, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ color: C.sun, fontSize: 12, fontWeight: '700' }}>DEMO</Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.sun },
            headerTintColor: C.ink,
            headerTitleStyle: { fontWeight: '800' },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerRight: () => <DemoTag />,
            contentStyle: { backgroundColor: C.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding/phone" options={{ title: 'Sign up' }} />
          <Stack.Screen name="onboarding/work-email" options={{ title: 'Work email' }} />
          <Stack.Screen name="onboarding/basics" options={{ title: 'The basics' }} />
          <Stack.Screen name="onboarding/questions" options={{ title: 'Your lifestyle' }} />
          <Stack.Screen name="onboarding/preview" options={{ title: 'Your profile' }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="person/[id]" options={{ title: 'Profile' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
          <Stack.Screen name="move-in/[id]" options={{ title: 'Move-in check', presentation: 'modal' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}

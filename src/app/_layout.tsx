import { router, useSegments } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/toast';
import { C } from '@/constants/theme';
import { StoreProvider, useStore } from '@/lib/store';

SplashScreen.preventAutoHideAsync();

function Gate() {
  const { ready, s } = useStore();
  const segments = useSegments();
  const onLogin = segments[0] === 'login';
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    if (!s.user && !onLogin) router.replace('/login');
    else if (s.user && onLogin) router.replace('/');
  }, [ready, s.user, onLogin]);

  return (
    <>
      <Stack screenOptions={{ headerTintColor: C.primaryDark, headerTitleStyle: { color: C.text, fontWeight: '700' }, contentStyle: { backgroundColor: C.bg }, headerBackTitle: '返回', headerTransparent: false, headerStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="machine/[id]" options={{ title: '機台' }} />
        <Stack.Screen name="report/[id]" options={{ title: '異常回報', presentation: 'modal' }} />
      </Stack>
      <Toast />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Gate />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

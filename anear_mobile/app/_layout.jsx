import { Stack, useRouter, useSegments, Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { View, ActivityIndicator } from 'react-native';

function AuthGate() {
  const segments = useSegments();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      try {
        const token = await SecureStore.getItemAsync('ANEAR_TOKEN');
        const inAuthGroup = segments[0] === 'Login' || segments[0] === 'Setup';

        if (!token && !inAuthGroup) {
          // No token and not trying to login/setup -> go to Login
          router.replace('/Login');
        } else if (token && inAuthGroup) {
          // Has token but trying to view Login/Setup -> go to home
          router.replace('/');
        }
      } catch (err) {
        console.error('Auth check error', err);
      } finally {
        setIsReady(true);
      }
    }
    checkAuth();
  }, [segments]);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#308eb3' }}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <AuthGate>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ presentation: '', title: '' }} />
        <Stack.Screen name="Login" />
        <Stack.Screen name="Setup" />
        <Stack.Screen name="Drive" />
        <Stack.Screen name="Activities" />
        <Stack.Screen name="MapMarking" />
        <Stack.Screen name="ManualDrive" />
      </Stack>
      <StatusBar style="light" />
    </AuthGate>
  );
}

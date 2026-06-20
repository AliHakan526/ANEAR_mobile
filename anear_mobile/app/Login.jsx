import { useRouter } from 'expo-router';
import { useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import {
  SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:3000/api/v1';
      const resp = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await resp.json();
      if (!resp.ok) return console.warn('Login failed', data);

      if (data.token) await SecureStore.setItemAsync('ANEAR_TOKEN', data.token);
      if (data.refreshToken) await SecureStore.setItemAsync('ANEAR_REFRESH', data.refreshToken);
      if (data.robot_id) await SecureStore.setItemAsync('ANEAR_ROBOT_ID', data.robot_id);

      router.replace('/');
    } catch (err) {
      console.error('Login error', err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome Back</Text>
        <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
        <TouchableOpacity style={styles.button} onPress={handleLogin}><Text style={styles.buttonText}>LOGIN</Text></TouchableOpacity>

        <TouchableOpacity style={styles.setupButton} onPress={() => router.push('/Setup')}>
          <Text style={styles.setupText}>Need an account? Setup your robot</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#308eb3' },
  content: { padding: 24, marginTop: 80 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 20 },
  input: { backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 12 },
  button: { backgroundColor: '#fff', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#308eb3', fontWeight: 'bold' },
  setupButton: { marginTop: 20, alignItems: 'center' },
  setupText: { color: '#E0F7FA', fontSize: 14, textDecorationLine: 'underline' }
});

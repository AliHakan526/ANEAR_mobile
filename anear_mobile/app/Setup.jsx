//change the localhost to your machine's local IP address if testing on a physical device




import { Ionicons } from '@expo/vector-icons';
import { useRouter } from "expo-router";
import { useState } from "react";
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import {
  KeyboardAvoidingView, Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View
} from "react-native";

export default function Setup() {
  const router = useRouter();
  const [robotId, setRobotId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Register, pair, and store tokens
  const handleStart = async () => {
    setErrorMsg("");
    setLoading(true);
    // request push token
    let pushToken = "fake_toke_for_IOS_bypass";
    try {
      if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus === 'granted') {
          try {
            const tokenData = await Notifications.getExpoPushTokenAsync({
              projectId: process.env.EXPO_PUBLIC_PROJECT_ID || "EXPO_GO_DEV_BYPASS" 
            });
            pushToken = tokenData.data;
          } catch (tokenErr) {
            console.warn("Expo Go block bypassed. Using fake token. Error:", tokenErr.message);
          }
        }
      }
    } catch (e) {
      console.warn('Push token retrieval failed', e.message || e);
    }

    try {
      const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:3000/api/v1';
      const resp = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, robot_id: robotId, fcm_push_token: pushToken })
      });
      const data = await resp.json();
      if (!resp.ok) {
        console.warn('Registration failed:', data);
        setErrorMsg(data.error || 'Kayıt başarısız. Tekrar dene.');
        setLoading(false);
        return;
      }

      if (data.token) await SecureStore.setItemAsync('ANEAR_TOKEN', data.token);
      if (data.refreshToken) await SecureStore.setItemAsync('ANEAR_REFRESH', data.refreshToken);
      if (data.robot_id) await SecureStore.setItemAsync('ANEAR_ROBOT_ID', data.robot_id);

      router.replace('/');
    } catch (err) {
      console.error('Registration error', err);
      setErrorMsg('Sunucuya bağlanılamadı. Backend çalışıyor mu?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.content}>
          {/* İKON VE BAŞLIK */}
          <View style={styles.headerArea}>
            <View style={styles.iconCircle}>
              <Ionicons name="settings-outline" size={40} color="#FFFFFF" />
            </View>
            <Text style={styles.title}>System Setup</Text>
            <Text style={styles.subtitle}>Connect your ANEAR device</Text>
          </View>

          {/* FORM ALANI */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Robot ID</Text>
              <TextInput 
                style={styles.input}
                placeholder="Ex: AN-2026-X"
                placeholderTextColor="#A0A0A0"
                value={robotId}
                onChangeText={setRobotId}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput 
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#A0A0A0"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput 
                style={styles.input}
                placeholder="Create a password"
                placeholderTextColor="#A0A0A0"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>
          </View>

          {/* HATA MESAJI */}
          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
            </View>
          ) : null}

          {/* BUTON */}
          <TouchableOpacity 
            style={[styles.button, loading && { opacity: 0.6 }]} 
            activeOpacity={0.8}
            onPress={handleStart}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Kayıt yapılıyor...' : 'LINK DEVICE'}</Text>
            {!loading && <Ionicons name="arrow-forward" size={20} color="#308eb3" />}
          </TouchableOpacity>

          <Text style={styles.footerNote}>
            Need help? Check the serial number under your robot.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#308eb3", // Ana tema rengimiz
  },
  content: {
    flex: 1,
    padding: 30,
    justifyContent: "center",
  },
  headerArea: {
    alignItems: "center",
    marginBottom: 40,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  subtitle: {
    fontSize: 15,
    color: "#E0F7FA",
    marginTop: 5,
  },
  form: {
    marginBottom: 30,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginLeft: 5,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    height: 55,
    paddingHorizontal: 20,
    fontSize: 16,
    color: "#2C3E50",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  button: {
    backgroundColor: "#FFFFFF",
    height: 60,
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  buttonText: {
    color: "#308eb3",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  footerNote: {
    textAlign: "center",
    color: "#E0F7FA",
    fontSize: 12,
    marginTop: 25,
    opacity: 0.7,
  },
  errorBox: {
    backgroundColor: 'rgba(255,50,50,0.85)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
  },
  errorText: {
    color: '#fff',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  }
});
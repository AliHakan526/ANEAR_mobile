import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import { fetchWithAuth } from "./lib/api";

// Logonun doğru dizinde olduğundan emin ol
const logo = require("../assets/logo.png");

export default function Main() {
  const router = useRouter();
  const [splashBool, setSplashBool] = useState(true);
  
  
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const handleLogout = async () => {
    try {
      await fetchWithAuth("/auth/logout", { method: "POST" });
    } catch (err) {
      console.warn("Logout request failed", err);
    } finally {
      await SecureStore.deleteItemAsync("ANEAR_TOKEN");
      await SecureStore.deleteItemAsync("ANEAR_REFRESH");
      await SecureStore.deleteItemAsync("ANEAR_ROBOT_ID");
      router.replace("/Login");
    }
  };

  useEffect(() => {
    // 2.5 saniye bekle, sonra animasyonu başlat
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0, // Opaklığı 0'a (görünmez) çek
        duration: 500, // Yarım saniye sürsün
        useNativeDriver: true, // Performans için native driver kullan
      }).start(() => {
        // Animasyon bitince ana ekrana geçiş yap
        setSplashBool(false);
      });
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (splashBool) {
    return (
      // View yerine Animated.View kullanıyoruz ki opaklık değişebilsin
      <Animated.View style={[styleForSplash.container, { opacity: fadeAnim }]}>
        <Image source={logo} style={styleForSplash.logo} resizeMode="contain" />
      </Animated.View>
    );
  }

  return (
    <View style={stylesForMain.pageContainer}>
      <View style={stylesForMain.textContainer}>
        <Text style={stylesForMain.title}>Welcome to ANEAR</Text>
        <Text style={stylesForMain.subtitle}>Control Panel</Text>
        <Text style={stylesForMain.text}>
          You can map your house and analyse toddler behaviour.
        </Text>
      </View>

      <View style={stylesForMain.bottomContainer}>
        {/* Ana Aksiyon Butonu */}
        <TouchableOpacity style={stylesForMain.primaryButton} activeOpacity={0.8} onPress={()=>{router.push("/Drive")}}>
          <Text style={stylesForMain.primaryButtonText}>Map the House</Text>
        </TouchableOpacity>

        {/* Manuel Sürüş Butonu */}
        <TouchableOpacity style={stylesForMain.secondaryButton} activeOpacity={0.7} onPress={() => router.push("/ManualDrive")}>
          <Text style={stylesForMain.secondaryButtonText}>Manual Drive (Camera View)</Text>
        </TouchableOpacity>

        {/* İkincil Aksiyon Butonu */}
        <TouchableOpacity style={stylesForMain.secondaryButton} activeOpacity={0.7} onPress={() => router.push("/Activities")}>
          <Text style={stylesForMain.secondaryButtonText}>See Child Past Activities</Text>
        </TouchableOpacity>

        <TouchableOpacity style={stylesForMain.logoutButton} activeOpacity={0.7} onPress={handleLogout}>
          <Text style={stylesForMain.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

// ANA SAYFA TASARIMI
const stylesForMain = StyleSheet.create({
  pageContainer: {
    flex: 1, // Ekranın tamamını kapla
    backgroundColor: "#308eb3",
    justifyContent: "space-evenly", // İçerikleri ekrana orantılı yay
    alignItems: "center",
    paddingHorizontal: 20,
  },
  textContainer: {
    alignItems: "center",
    marginTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#E0F7FA",
    marginBottom: 20,
    letterSpacing: 1,
  },
  text: {
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    lineHeight: 24,
    opacity: 0.9,
    paddingHorizontal: 10,
  },
  bottomContainer: {
    width: "100%",
    alignItems: "center",
    gap: 15, // Butonlar arası boşluk (React Native'in yeni özelliklerinden)
  },
  primaryButton: {
    backgroundColor: "#FFFFFF",
    width: "90%",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
    // Android Gölge
    elevation: 5,
    // iOS Gölge
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  primaryButtonText: {
    color: "#308eb3", // Arka plan rengini yazıya vererek kontrast yarattık
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 1,
  },
  secondaryButton: {
    backgroundColor: "rgba(255, 255, 255, 0.15)", // Yarı şeffaf beyaz
    width: "90%",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  logoutButton: {
    width: "90%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  logoutButtonText: {
    color: "#E0F7FA",
    fontSize: 14,
    fontWeight: "700",
  }
});

// AÇILIŞ EKRANI TASARIMI
const styleForSplash = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#308eb3",
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    height: 120,
    width: 250, // "auto" bazen RN'de sorun yaratır, spesifik değer veya % vermek iyidir
  }
});

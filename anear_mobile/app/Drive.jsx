import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import {useROS} from '../ros/rosControlCmdVel';

export default function ManualControlScreen() {
  const router = useRouter();
  const ROBOT_IP = process.env.EXPO_PUBLIC_ROBOT_IP || "192.168.1.100";
  const { publishTwist, stop } = useROS(ROBOT_IP);
  const [xVel,setXVel] = useState(0.6);
  const [yawVel,setYawVel] = useState(0.6);

  const sendCommandLog = (direction, x, z) => {
    console.log(`Hareket: ${direction} | x: ${x}, z: ${z}`);
    publishTwist(x, z);
  };

  const stopRobotLog = () => {
    console.log("DUR!");    
    stop();
  };
  const increaseSpeed = () => {
    if (yawVel < 1.8) {
      // Sayıyı 1 ondalık basamakta sabitliyoruz
      setXVel(prev => Math.round((prev + 0.2) * 10) / 10);
      setYawVel(prev => Math.round((prev + 0.2) * 10) / 10);
    }
  };

  const decreaseSpeed = () => {
    if (yawVel > 0.2) {
      setXVel(prev => Math.round((prev - 0.2) * 10) / 10);
      setYawVel(prev => Math.round((prev - 0.2) * 10) / 10);
    }
  };

  return (
    <View style={styles.container}>
      
      <View style={styles.header}>
        <Text style={styles.title}>Manual Mapping</Text>
        <Text style={styles.subtitle}>Drive ANEAR to explore the environment</Text>
      </View>

      <View style={styles.dpadContainer}>
        
        {/* İLERİ */}
        <View style={styles.row}>
          <TouchableOpacity 
            style={styles.button}
            onPressIn={() => sendCommandLog('FORWARD', xVel, 0.0)} 
            onPressOut={stopRobotLog}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-up" size={45} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* SOL ve SAĞ */}
        <View style={styles.middleRow}>
          <TouchableOpacity 
            style={styles.button}
            onPressIn={() => sendCommandLog('LEFT', 0.0, yawVel)} 
            onPressOut={stopRobotLog}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-back" size={45} color="#308eb3" />
          </TouchableOpacity>

          <View style={styles.centerSpace}>
             <Ionicons name="radio-button-on" size={24} color="rgba(255,255,255,0.3)" />
          </View>

          <TouchableOpacity 
            style={styles.button}
            onPressIn={() => sendCommandLog('RIGHT', 0.0, -1*yawVel)} 
            onPressOut={stopRobotLog}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-forward" size={45} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* GERİ */}
        <View style={styles.row}>
          <TouchableOpacity 
            style={styles.button}
            onPressIn={() => sendCommandLog('BACK', -1*xVel, 0.0)} 
            onPressOut={stopRobotLog}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-down" size={45} color="#308eb3" />
          </TouchableOpacity>
        </View>

      </View>

      <TouchableOpacity style={styles.finishButton} onPress={() => router.push('/MapMarking')}>
        <Text style={styles.finishButtonText}>Finish Teleop & Mark Map</Text>
        <Ionicons name="arrow-forward" size={20} color="#308eb3" />
      </TouchableOpacity>

      <View style={styles.footer}>
        <View style={styles.speedTextContainer}>
           <Text style={styles.footerText}>Robot Speed</Text>
           {/* Hızı ekranda görmek iyi bir UI/UX deneyimidir */}
           <Text style={styles.speedValue}>{xVel.toFixed(1)} m/s</Text>
        </View>
        
        <View style={styles.speedButtonsContainer}>
          <TouchableOpacity
            style={styles.smallButton}
            onPress={increaseSpeed}
          >
            <Ionicons name='add' size={30} color="#308eb3" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.smallButton}
            onPress={decreaseSpeed}
          >
            <Ionicons name='remove' size={30} color="#308eb3" />
          </TouchableOpacity>
        </View>
      </View>

    </View>
  );
}

// ... styles kısmı sendekiyle tamamen aynı

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#308eb3', // Uygulamanın ana tema rengi
    alignItems: 'center',
    justifyContent: 'center', // Her şeyi dikeyde ortala
  },
  header: {
    position: 'absolute',
    top: 80,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#E0F7FA',
    marginTop: 5,
  },
  dpadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 50,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  middleRow: {
    flexDirection: 'row', // Butonları yan yana diz
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10, // Üst ve alt butonlarla arasına boşluk bırak
  },
  centerSpace: {
    width: 80, // Sol ve Sağ butonları arasındaki mesafe
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 75,
    height: 75,
    backgroundColor: '#FFFFFF',
    borderRadius: 40, // Tam yuvarlak butonlar
    alignItems: 'center',
    justifyContent: 'center',
    // Android için Gölgelendirme
    elevation: 8,
    // iOS için Gölgelendirme
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  footer: {
    position: "absolute",
    bottom: 30, // Ekranın en dibine yapışmasın diye biraz yukarı aldık
    width: "90%",
    padding: 15,
    backgroundColor: "rgba(0, 0, 0, 0.2)", // Hafif transparan bir arka plan
    borderRadius: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  speedTextContainer: {
    flexDirection: "column",
  },
  footerText: {
    color: "#E0F7FA",
    fontSize: 14,
  },
  speedValue: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },
  speedButtonsContainer: {
    flexDirection: "row",
    gap: 15,
  },
  smallButton: {
    width: 50,
    height: 50,
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  finishButton: {
    backgroundColor: '#FFFFFF',
    marginTop: 40,
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  finishButtonText: {
    color: '#308eb3',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useROS } from '../ros/rosControlCmdVel';
import { useLiveMap } from '../ros/rosLiveMap';

export default function ManualControlScreen() {
  const router = useRouter();
  const ROBOT_IP = process.env.EXPO_PUBLIC_ROBOT_IP || '192.168.1.100';

  const { publishTwist, stop } = useROS(ROBOT_IP);
  const { mapImageBase64, connected, lastUpdated } = useLiveMap(ROBOT_IP);

  const [xVel, setXVel] = useState(0.6);
  const [yawVel, setYawVel] = useState(0.6);

  const sendCommand = (direction, x, z) => {
    console.log(`Hareket: ${direction} | x: ${x}, z: ${z}`);
    publishTwist(x, z);
  };

  const stopRobot = () => {
    console.log('DUR!');
    stop();
  };

  const increaseSpeed = () => {
    if (yawVel < 1.8) {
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

  const formatTime = (date) => {
    if (!date) return '--:--';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <View style={styles.container}>

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <Text style={styles.title}>Manual Mapping</Text>
        <Text style={styles.subtitle}>Drive ANEAR to explore the environment</Text>
      </View>

      {/* ── LIVE MAP PANEL ── */}
      <View style={styles.mapPanel}>
        {/* Status bar */}
        <View style={styles.mapStatusBar}>
          <View style={[styles.dot, connected ? styles.dotGreen : styles.dotRed]} />
          <Text style={styles.mapStatusText}>
            {connected ? 'Live' : 'Disconnected'}
          </Text>
          <Text style={styles.mapUpdateText}>
            {lastUpdated ? `Updated ${formatTime(lastUpdated)}` : 'Waiting…'}
          </Text>
        </View>

        {/* Map image */}
        {mapImageBase64 ? (
          <Image
            source={{ uri: `data:image/png;base64,${mapImageBase64}` }}
            style={styles.mapImage}
            contentFit="contain"
            transition={200}
          />
        ) : (
          <View style={styles.mapPlaceholder}>
            <ActivityIndicator size="large" color="rgba(255,255,255,0.5)" />
            <Text style={styles.mapPlaceholderText}>
              {connected ? 'Waiting for map data…' : 'Connecting to robot…'}
            </Text>
          </View>
        )}
      </View>

      {/* ── D-PAD CONTROLS ── */}
      <View style={styles.dpadContainer}>

        {/* İLERİ */}
        <View style={styles.row}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('FORWARD', xVel, 0.0)}
            onPressOut={stopRobot}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-up" size={40} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* SOL · CENTER · SAĞ */}
        <View style={styles.middleRow}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('LEFT', 0.0, yawVel)}
            onPressOut={stopRobot}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-back" size={40} color="#308eb3" />
          </TouchableOpacity>

          <View style={styles.centerSpace}>
            <Ionicons name="radio-button-on" size={20} color="rgba(255,255,255,0.3)" />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('RIGHT', 0.0, -1 * yawVel)}
            onPressOut={stopRobot}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-forward" size={40} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* GERİ */}
        <View style={styles.row}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('BACK', -1 * xVel, 0.0)}
            onPressOut={stopRobot}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-down" size={40} color="#308eb3" />
          </TouchableOpacity>
        </View>

      </View>

      {/* ── FINISH BUTTON ── */}
      <TouchableOpacity style={styles.finishButton} onPress={() => router.push('/MapMarking')}>
        <Text style={styles.finishButtonText}>Finish Teleop &amp; Mark Map</Text>
        <Ionicons name="arrow-forward" size={18} color="#308eb3" />
      </TouchableOpacity>

      {/* ── SPEED FOOTER ── */}
      <View style={styles.footer}>
        <View style={styles.speedTextContainer}>
          <Text style={styles.footerText}>Robot Speed</Text>
          <Text style={styles.speedValue}>{xVel.toFixed(1)} m/s</Text>
        </View>
        <View style={styles.speedButtonsContainer}>
          <TouchableOpacity style={styles.smallButton} onPress={increaseSpeed}>
            <Ionicons name="add" size={28} color="#308eb3" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.smallButton} onPress={decreaseSpeed}>
            <Ionicons name="remove" size={28} color="#308eb3" />
          </TouchableOpacity>
        </View>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#308eb3',
    alignItems: 'center',
    paddingTop: 55,
    paddingBottom: 0,
  },

  // ── Header ──────────────────────────────────────────────────────────
  header: {
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 13,
    color: '#E0F7FA',
    marginTop: 3,
  },

  // ── Live Map Panel ──────────────────────────────────────────────────
  mapPanel: {
    width: '92%',
    height: 240,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  mapStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,0,0,0.3)',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotGreen: { backgroundColor: '#4caf50' },
  dotRed:   { backgroundColor: '#f44336' },
  mapStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  mapUpdateText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
  },

  mapImage: {
    flex: 1,
    width: '100%',
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  mapPlaceholderText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
  },

  // ── D-Pad ───────────────────────────────────────────────────────────
  dpadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  middleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  centerSpace: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 68,
    height: 68,
    backgroundColor: '#FFFFFF',
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },

  // ── Finish Button ────────────────────────────────────────────────────
  finishButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginBottom: 14,
  },
  finishButtonText: {
    color: '#308eb3',
    fontSize: 15,
    fontWeight: 'bold',
  },

  // ── Speed Footer ────────────────────────────────────────────────────
  footer: {
    width: '92%',
    padding: 14,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  speedTextContainer: {
    flexDirection: 'column',
  },
  footerText: {
    color: '#E0F7FA',
    fontSize: 13,
  },
  speedValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  speedButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  smallButton: {
    width: 48,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useManualDrive } from '../ros/rosManualDrive';
import { useCameraFeed } from '../ros/rosCameraFeed';
import { useParentActivation } from '../ros/rosParentActivation';


const DRIVE_TOPIC  = '/parent_vel';                  
const CAMERA_TOPIC = '/cam1/camera_face/image_raw';      


export default function ManualDriveScreen() {
  const router   = useRouter();
  const ROBOT_IP = process.env.EXPO_PUBLIC_ROBOT_IP || '192.168.1.100';

  useParentActivation(ROBOT_IP);
  const { publishTwist, stop } = useManualDrive(ROBOT_IP, DRIVE_TOPIC);
  const { frameBase64, connected } = useCameraFeed(ROBOT_IP, CAMERA_TOPIC);

  const [xVel,   setXVel]   = useState(0.6);
  const [yawVel, setYawVel] = useState(0.6);

  const sendCommand = (dir, x, z) => {
    console.log(`[ManualDrive] ${dir} | x:${x} z:${z}`);
    publishTwist(x, z);
  };

  const increaseSpeed = () => {
    if (yawVel < 1.8) {
      setXVel(p   => Math.round((p + 0.2) * 10) / 10);
      setYawVel(p => Math.round((p + 0.2) * 10) / 10);
    }
  };

  const decreaseSpeed = () => {
    if (yawVel > 0.2) {
      setXVel(p   => Math.round((p - 0.2) * 10) / 10);
      setYawVel(p => Math.round((p - 0.2) * 10) / 10);
    }
  };

  return (
    <View style={styles.container}>

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Manual Drive</Text>
          <Text style={styles.subtitle}>Direct robot control</Text>
        </View>
      </View>

      {/* ── CAMERA FEED ────────────────────────────────────────────────── */}
      <View style={styles.cameraPanel}>

        {/* Status chip */}
        <View style={styles.cameraStatusBar}>
          <View style={[styles.dot, connected ? styles.dotGreen : styles.dotRed]} />
          <Text style={styles.cameraStatusText}>
            {connected ? 'Camera Live' : 'Connecting…'}
          </Text>
          <Ionicons name="videocam" size={14} color="rgba(255,255,255,0.6)" />
        </View>

        {frameBase64 ? (
          <Image
            source={{ uri: frameBase64 }}
            style={styles.cameraImage}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <View style={styles.cameraPlaceholder}>
            <Ionicons name="videocam-off-outline" size={48} color="rgba(255,255,255,0.3)" />
            <ActivityIndicator
              size="small"
              color="rgba(255,255,255,0.5)"
              style={{ marginTop: 10 }}
            />
            <Text style={styles.placeholderText}>
              {connected ? 'Waiting for camera…' : 'Connecting to robot…'}
            </Text>
          </View>
        )}
      </View>

      {/* ── D-PAD ──────────────────────────────────────────────────────── */}
      <View style={styles.dpadContainer}>

        {/* Forward */}
        <View style={styles.row}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('FORWARD', xVel, 0)}
            onPressOut={stop}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-up" size={38} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* Left · Center · Right */}
        <View style={styles.middleRow}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('LEFT', 0, yawVel)}
            onPressOut={stop}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-back" size={38} color="#308eb3" />
          </TouchableOpacity>

          <View style={styles.centerSpace}>
            <Ionicons name="radio-button-on" size={20} color="rgba(255,255,255,0.3)" />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('RIGHT', 0, -yawVel)}
            onPressOut={stop}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-forward" size={38} color="#308eb3" />
          </TouchableOpacity>
        </View>

        {/* Backward */}
        <View style={styles.row}>
          <TouchableOpacity
            style={styles.button}
            onPressIn={() => sendCommand('BACK', -xVel, 0)}
            onPressOut={stop}
            activeOpacity={0.6}
          >
            <Ionicons name="caret-down" size={38} color="#308eb3" />
          </TouchableOpacity>
        </View>

      </View>

      {/* ── SPEED FOOTER ───────────────────────────────────────────────── */}
      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Robot Speed</Text>
          <Text style={styles.footerSpeed}>{xVel.toFixed(1)} m/s</Text>
        </View>
        <View style={styles.speedBtns}>
          <TouchableOpacity style={styles.smallBtn} onPress={increaseSpeed}>
            <Ionicons name="add" size={26} color="#308eb3" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.smallBtn} onPress={decreaseSpeed}>
            <Ionicons name="remove" size={26} color="#308eb3" />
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
    paddingTop: 50,
  },

  // ── Header ────────────────────────────────────────────────────────────
  header: {
    width: '92%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 12,
    color: '#E0F7FA',
    marginTop: 1,
  },

  // ── Camera Panel ──────────────────────────────────────────────────────
  cameraPanel: {
    width: '92%',
    height: 230,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  cameraStatusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.45)',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotGreen: { backgroundColor: '#4caf50' },
  dotRed:   { backgroundColor: '#f44336' },
  cameraStatusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  cameraImage: {
    flex: 1,
    width: '100%',
  },
  cameraPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 30, // leave room for status bar
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    marginTop: 4,
  },

  // ── D-Pad ─────────────────────────────────────────────────────────────
  dpadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
    width: 68,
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

  // ── Speed Footer ──────────────────────────────────────────────────────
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
  footerLabel: {
    color: '#E0F7FA',
    fontSize: 13,
  },
  footerSpeed: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  speedBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  smallBtn: {
    width: 46,
    height: 46,
    backgroundColor: '#FFFFFF',
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
});

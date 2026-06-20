import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, PanResponder, SafeAreaView,
  StyleSheet, Text, TouchableOpacity, View, Image
} from "react-native";
import Svg, { Circle, Line } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useMapROS } from '../ros/rosControleMap';

/**
 * Danger zone model: { cx, cy, r }  — all values normalised 0.0..1.0
 *   cx, cy  = centre of the zone relative to the map container
 *   r       = radius relative to the container WIDTH
 *
 * This is intentionally simpler than free-form polygons and maps cleanly
 * to the ROS side (centre pixel + radius in map-pixels after denormalisation).
 */

export default function MapMarking() {
  const router = useRouter();

  const ROBOT_IP = process.env.EXPO_PUBLIC_ROBOT_IP || "192.168.1.100";
  const { mapImageBase64, mapTimedOut, sendDangerZones, retryMapFetch } = useMapROS(ROBOT_IP);

  // ── Tool mode ────────────────────────────────────────────────────────────
  // 'draw'   – tap-and-drag to place a circle zone
  // 'select' – pan / pinch-zoom the map
  const [activeTool, setActiveTool] = useState('draw');
  const activeToolRef = useRef('draw');

  // ── Image rendering fallback ─────────────────────────────────────────────
  // ROS maps are often 8-bit grayscale PNGs. React Native's Image component
  // can't render them on some platforms. We try PNG first, then JPEG, then
  // show a visible error overlay instead of a silent black screen.
  const [imgMime, setImgMime] = useState('image/png');
  const [imgFailed, setImgFailed] = useState(false);
  const cleanBase64 = mapImageBase64 ? mapImageBase64.replace(/\s/g, '') : null;
  useEffect(() => { activeToolRef.current = activeTool; }, [activeTool]);

  // ── Saved zones & live-preview state ────────────────────────────────────
  const [zones, setZones] = useState([]); // [{cx, cy, r}, ...]
  const [preview, setPreview] = useState(null); // {cx, cy, r} while dragging

  // ── Container dimensions — stored in a ref so PanResponder can read live ─
  // (PanResponder is created once; closures over state variables go stale.)
  const dimRef = useRef({ width: 0, height: 0 });
  const [dimState, setDimState] = useState({ width: 0, height: 0 }); // for re-renders

  const handleLayout = (event) => {
    const { width, height } = event.nativeEvent.layout;
    dimRef.current = { width, height };
    setDimState({ width, height });
  };

  // ── Pan / zoom for 'select' mode ─────────────────────────────────────────
  const pan = useRef(new Animated.ValueXY()).current;
  const scale = useRef(new Animated.Value(1)).current;

  // ── Draw-gesture tracking ────────────────────────────────────────────────
  // We store the gesture start point here so onPanResponderMove can compute
  // the radius without stale-closure issues.
  const drawStart = useRef(null); // { normX, normY } at finger-down

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      // ── Finger DOWN ────────────────────────────────────────────────────
      onPanResponderGrant: (evt) => {
        const tool = activeToolRef.current;
        const { width, height } = dimRef.current; // always fresh

        if (tool === 'select') {
          pan.extractOffset();
        } else if (tool === 'draw' && width > 0) {
          // locationX/Y on nativeEvent = coordinates relative to the touched view
          const normX = evt.nativeEvent.locationX / width;
          const normY = evt.nativeEvent.locationY / height;
          drawStart.current = { normX, normY };
          setPreview({ cx: normX, cy: normY, r: 0 });
        }
      },

      // ── Finger MOVE ────────────────────────────────────────────────────
      onPanResponderMove: (evt, gestureState) => {
        const tool = activeToolRef.current;
        const { width, height } = dimRef.current;
        const touches = evt.nativeEvent.touches;

        if (tool === 'select') {
          if (touches.length === 1) {
            pan.setValue({ x: gestureState.dx, y: gestureState.dy });
          } else if (touches.length === 2) {
            const dist = Math.hypot(
              touches[0].pageX - touches[1].pageX,
              touches[0].pageY - touches[1].pageY
            );
            scale.setValue(Math.max(1, dist / 100));
          }
        } else if (tool === 'draw' && drawStart.current && width > 0) {
          // Radius = Euclidean distance from start, normalised by width
          const dx = (evt.nativeEvent.locationX / width) - drawStart.current.normX;
          const dy = (evt.nativeEvent.locationY / height) - drawStart.current.normY;
          const r = Math.hypot(dx, dy * (width / height)); // keep r in width-units
          setPreview({ cx: drawStart.current.normX, cy: drawStart.current.normY, r });
        }
      },

      // ── Finger UP ──────────────────────────────────────────────────────
      onPanResponderRelease: (evt) => {
        const tool = activeToolRef.current;
        const { width, height } = dimRef.current;

        if (tool === 'select') {
          pan.flattenOffset();
        } else if (tool === 'draw' && drawStart.current) {
          const dx = (evt.nativeEvent.locationX / width) - drawStart.current.normX;
          const dy = (evt.nativeEvent.locationY / height) - drawStart.current.normY;
          const r = Math.hypot(dx, dy * (width / height));

          // Capture values into locals BEFORE clearing the ref.
          // setZones updater runs asynchronously — if we null the ref first,
          // the updater callback reads null and crashes.
          const savedCx = drawStart.current.normX;
          const savedCy = drawStart.current.normY;
          drawStart.current = null;
          setPreview(null);

          if (r > 0.01) {
            setZones(prev => [...prev, { cx: savedCx, cy: savedCy, r }]);
          }
        }
      },
    })
  ).current;

  // ── Helpers for converting normalised coords → SVG pixels ───────────────
  const toAbs = (normVal, dimension) => normVal * dimension;
  // Radius is stored normalised to WIDTH, so multiply by width in both axes
  const toAbsR = (normR) => normR * dimState.width;

  // ── Confirm & send ───────────────────────────────────────────────────────
  const handleConfirmMap = () => {
    if (zones.length === 0) {
      alert("No danger zones marked! Tap and drag on the map to draw a zone.");
      return;
    }
    sendDangerZones(zones); // [{cx, cy, r}, ...] — all normalised
    router.replace('/');
  };

  // ── Loading screen ───────────────────────────────────────────────────────
  if (!mapImageBase64) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        {mapTimedOut ? (
          <>
            <MaterialCommunityIcons name="wifi-alert" size={52} color="#E74C3C" />
            <Text style={[styles.loadingText, { color: '#E74C3C', marginTop: 16 }]}>
              Map image not received.
            </Text>
            <Text style={[styles.loadingText, { fontSize: 12, color: '#666', marginTop: 4 }]}>
              The robot may not have published the map yet,{"\n"}or it published before the app connected.
            </Text>
            <TouchableOpacity style={styles.retryButton} onPress={retryMapFetch}>
              <Text style={styles.retryButtonText}>Retry Connection</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color="#308eb3" />
            <Text style={styles.loadingText}>Waiting for map snapshot from robot…</Text>
            <Text style={[styles.loadingText, { fontSize: 11, color: '#999', marginTop: 4 }]}>
              Will show retry button if not received in 10s
            </Text>
          </>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Map Editor</Text>
        <Text style={styles.headerSubtitle}>
          {activeTool === 'draw'
            ? `Tap & drag to mark a danger zone  •  ${zones.length} zone${zones.length !== 1 ? 's' : ''} placed`
            : "Drag and pinch to navigate the map"}
        </Text>
      </View>

      {/* ── Tool selector ── */}
      <View style={styles.toolSelector}>
        <TouchableOpacity
          style={[styles.modeButton, activeTool === 'select' && styles.activeMode]}
          onPress={() => setActiveTool('select')}
        >
          <MaterialCommunityIcons
            name="cursor-default-click" size={22}
            color={activeTool === 'select' ? "#FFFFFF" : "#308eb3"}
          />
          <Text style={[styles.modeText, activeTool === 'select' && styles.activeModeText]}>
            Select / Zoom
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, activeTool === 'draw' && styles.activeMode]}
          onPress={() => setActiveTool('draw')}
        >
          <FontAwesome5
            name="circle-notch" size={18}
            color={activeTool === 'draw' ? "#FFFFFF" : "#308eb3"}
          />
          <Text style={[styles.modeText, activeTool === 'draw' && styles.activeModeText]}>
            Draw Zone
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Map canvas ── */}
      <View style={styles.mapContainer} onLayout={handleLayout}>
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.animatedMapWrapper,
            { transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }] }
          ]}
        >
          {/* Map image — tries PNG first, falls back to JPEG (ROS grayscale
               PNG maps often can't be rendered by React Native's Image). */}
          {!imgFailed ? (
            <Image
              source={{ uri: `data:${imgMime};base64,${cleanBase64}` }}
              style={styles.mapImage}
              resizeMode="stretch"
              onError={(e) => {
                console.warn(`Map image failed as ${imgMime}:`, e.nativeEvent.error);
                if (imgMime === 'image/png') {
                  // Try JPEG encoding next
                  setImgMime('image/jpeg');
                } else {
                  // Both failed — show the error overlay
                  setImgFailed(true);
                }
              }}
            />
          ) : (
            <View style={styles.imgErrorOverlay}>
              <MaterialCommunityIcons name="image-broken-variant" size={48} color="#aaa" />
              <Text style={styles.imgErrorTitle}>Map Preview Unavailable</Text>
              <Text style={styles.imgErrorBody}>
                The robot sent a valid image but React Native cannot decode it.{"\n"}
                Fix: publish the map as RGB PNG or JPEG from the ROS side.
              </Text>
              <Text style={styles.imgErrorHint}>
                You can still draw zones blindly and confirm — zones will be sent correctly.
              </Text>
            </View>
          )}

          {/* SVG overlay — pointerEvents="none" so touches still hit the Animated.View */}
          <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            {dimState.width > 0 && (
              <Svg style={StyleSheet.absoluteFill}>

                {/* Saved zones */}
                {zones.map((z, i) => {
                  const absCx = toAbs(z.cx, dimState.width);
                  const absCy = toAbs(z.cy, dimState.height);
                  const absR  = toAbsR(z.r);
                  return (
                    <React.Fragment key={i}>
                      {/* Filled danger circle */}
                      <Circle
                        cx={absCx} cy={absCy} r={absR}
                        fill="rgba(231, 76, 60, 0.25)"
                        stroke="rgba(231, 76, 60, 0.9)"
                        strokeWidth="2.5"
                        strokeDasharray="6,3"
                      />
                      {/* Centre dot */}
                      <Circle cx={absCx} cy={absCy} r="5" fill="#E74C3C" />
                      {/* Cross-hair lines */}
                      <Line x1={absCx - 8} y1={absCy} x2={absCx + 8} y2={absCy}
                        stroke="#E74C3C" strokeWidth="1.5" />
                      <Line x1={absCx} y1={absCy - 8} x2={absCx} y2={absCy + 8}
                        stroke="#E74C3C" strokeWidth="1.5" />
                    </React.Fragment>
                  );
                })}

                {/* Live preview while dragging */}
                {preview && preview.r > 0 && (() => {
                  const px = toAbs(preview.cx, dimState.width);
                  const py = toAbs(preview.cy, dimState.height);
                  const pr = toAbsR(preview.r);
                  return (
                    <React.Fragment>
                      <Circle
                        cx={px} cy={py} r={pr}
                        fill="rgba(231, 76, 60, 0.15)"
                        stroke="rgba(231, 76, 60, 0.7)"
                        strokeWidth="2"
                        strokeDasharray="5,3"
                      />
                      <Circle cx={px} cy={py} r="5" fill="#E74C3C" />
                    </React.Fragment>
                  );
                })()}
              </Svg>
            )}
          </View>
        </Animated.View>
      </View>

      {/* ── Action row ── */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => { setZones([]); setPreview(null); }}
        >
          <Text style={styles.cancelButtonText}>Clear All</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleConfirmMap}>
          <Text style={styles.saveButtonText}>Confirm Map</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: "#F0F3F6" },
  centered:           { justifyContent: 'center', alignItems: 'center' },
  header:             { padding: 15, backgroundColor: "#308eb3", alignItems: "center" },
  headerTitle:        { fontSize: 20, fontWeight: "bold", color: "#FFFFFF" },
  headerSubtitle:     { fontSize: 12, color: "#E0F7FA", textAlign: 'center' },
  loadingText:        { marginTop: 20, color: '#2C3E50', fontWeight: '600', paddingHorizontal: 20, textAlign: 'center' },
  toolSelector:       { flexDirection: "row", backgroundColor: "#FFFFFF", margin: 10, borderRadius: 12, padding: 5, elevation: 3 },
  modeButton:         { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 8, gap: 8 },
  activeMode:         { backgroundColor: "#308eb3" },
  modeText:           { fontSize: 14, fontWeight: "600", color: "#308eb3" },
  activeModeText:     { color: "#FFFFFF" },
  mapContainer:       { flex: 1, marginHorizontal: 15, backgroundColor: "#1a1a2e", borderRadius: 15, overflow: "hidden" },
  animatedMapWrapper: { flex: 1, width: '100%', height: '100%' },
  mapImage:           { width: '100%', height: '100%' },
  imgErrorOverlay:    { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 10 },
  imgErrorTitle:      { fontSize: 16, fontWeight: '700', color: '#ccc', textAlign: 'center' },
  imgErrorBody:       { fontSize: 12, color: '#888', textAlign: 'center', lineHeight: 18 },
  imgErrorHint:       { fontSize: 11, color: '#308eb3', textAlign: 'center', marginTop: 6, fontStyle: 'italic' },
  actionButtons:      { flexDirection: "row", padding: 15, gap: 10 },
  cancelButton:       { flex: 1, paddingVertical: 15, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: "#E74C3C" },
  cancelButtonText:   { color: "#E74C3C", fontWeight: "bold" },
  saveButton:         { flex: 1, backgroundColor: "#27AE60", paddingVertical: 15, borderRadius: 10, alignItems: "center" },
  saveButtonText:     { color: "#FFFFFF", fontWeight: "bold" },
  retryButton:        { marginTop: 24, backgroundColor: "#308eb3", paddingHorizontal: 32, paddingVertical: 14, borderRadius: 10 },
  retryButtonText:    { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
});
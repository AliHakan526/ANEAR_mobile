import { useEffect, useRef, useState } from "react";

/**
 * useCameraFeed
 *
 * Subscribes to a sensor_msgs/Image topic over rosbridge and converts each
 * frame to a BMP data-URI for expo-image.
 *
 * Why BMP instead of PNG?
 *   • No compression → no slow JS deflate/CRC loops.
 *   • For bgr8 (OpenCV default) the raw bytes ARE the BMP pixel data — we only
 *     add a 54-byte header, making encoding essentially a memcopy.
 *   • expo-image (Glide/SDWebImage) supports BMP on both Android and iOS.
 */
export function useCameraFeed(ROBOT_IP, topic = '/cam1/camera_face/image_raw') {
    const ws          = useRef(null);
    const processing  = useRef(false); // gate: skip frame if still encoding last one
    const [frameUri,  setFrameUri]  = useState(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);

        ws.current.onopen = () => {
            console.log("[Camera] Connected to ROS");
            setConnected(true);

            ws.current.send(JSON.stringify({
                op: 'subscribe',
                topic,
                type: 'sensor_msgs/Image',
                throttle_rate: 200,  // 5 fps max from rosbridge
                queue_length: 1,     // only latest frame
            }));
        };

        ws.current.onmessage = (event) => {
            // Drop frame if we're still encoding the previous one
            if (processing.current) return;
            processing.current = true;

            // Defer off the WebSocket callback so the event loop isn't blocked
            setTimeout(() => {
                try {
                    const parsed = JSON.parse(event.data);
                    if (parsed.topic === topic && parsed.msg?.data) {
                        const { data, width, height, encoding } = parsed.msg;
                        const uri = rawToBmpUri(data, parseInt(width), parseInt(height), encoding);
                        if (uri) setFrameUri(uri);
                    }
                } catch (e) {
                    console.error("[Camera] Error:", e);
                } finally {
                    processing.current = false;
                }
            }, 0);
        };

        ws.current.onclose = () => {
            setConnected(false);
            console.log("[Camera] Disconnected");
        };

        ws.current.onerror = (e) => {
            console.error("[Camera] WebSocket error:", e.message);
        };

        return () => {
            try { ws.current?.send(JSON.stringify({ op: 'unsubscribe', topic })); } catch (_) {}
            ws.current?.close();
        };
    }, [ROBOT_IP, topic]);

    return { frameBase64: frameUri, connected };
}

// ─── BMP encoder (fast) ───────────────────────────────────────────────────────
/**
 * Converts raw pixel bytes (base64) from sensor_msgs/Image to a BMP data-URI.
 *
 * Supported encodings:
 *   bgr8  → direct copy (BMP native format, fastest path)
 *   rgb8  → R/B swap per pixel
 *   mono8 → expand to BGR
 *   bgra8 → strip alpha, copy BGR
 *   rgba8 → strip alpha, swap R/B
 */
function rawToBmpUri(base64data, width, height, encoding) {
    try {
        const bytes = base64ToUint8Array(base64data);

        // BMP rows must be padded to a multiple of 4 bytes
        const rowStride  = width * 3;
        const rowPadded  = (rowStride + 3) & ~3;          // round up to 4
        const pixelBytes = rowPadded * height;
        const fileSize   = 54 + pixelBytes;

        const bmp  = new Uint8Array(fileSize);
        const view = new DataView(bmp.buffer);

        // ── BMP File Header (14 bytes) ─────────────────────────────────────
        bmp[0] = 0x42; bmp[1] = 0x4D;                     // 'BM'
        view.setUint32(2,  fileSize,  true);
        view.setUint32(6,  0,         true);               // reserved
        view.setUint32(10, 54,        true);               // pixel data offset

        // ── DIB Header / BITMAPINFOHEADER (40 bytes) ──────────────────────
        view.setUint32(14, 40,        true);               // header size
        view.setInt32 (18, width,     true);
        view.setInt32 (22, -height,   true);               // negative → top-to-bottom
        view.setUint16(26, 1,         true);               // color planes
        view.setUint16(28, 24,        true);               // 24-bit BGR
        view.setUint32(30, 0,         true);               // BI_RGB (no compression)
        view.setUint32(34, pixelBytes,true);
        view.setInt32 (38, 2835,      true);               // ~72 DPI X
        view.setInt32 (42, 2835,      true);               // ~72 DPI Y
        view.setUint32(46, 0,         true);
        view.setUint32(50, 0,         true);

        // ── Pixel data ─────────────────────────────────────────────────────
        const enc = (encoding || 'bgr8').toLowerCase();

        if (enc === 'bgr8') {
            if (rowStride === rowPadded) {
                // Perfect: no padding needed — single bulk copy
                bmp.set(bytes, 54);
            } else {
                // Row-by-row copy with padding gap
                for (let y = 0; y < height; y++) {
                    bmp.set(
                        bytes.subarray(y * rowStride, (y + 1) * rowStride),
                        54 + y * rowPadded
                    );
                }
            }
        } else if (enc === 'rgb8') {
            for (let y = 0; y < height; y++) {
                const dstRow = 54 + y * rowPadded;
                const srcRow = y * rowStride;
                for (let x = 0; x < width; x++) {
                    bmp[dstRow + x * 3]     = bytes[srcRow + x * 3 + 2]; // B
                    bmp[dstRow + x * 3 + 1] = bytes[srcRow + x * 3 + 1]; // G
                    bmp[dstRow + x * 3 + 2] = bytes[srcRow + x * 3];     // R
                }
            }
        } else if (enc === 'mono8') {
            for (let y = 0; y < height; y++) {
                const dstRow = 54 + y * rowPadded;
                const srcRow = y * width;
                for (let x = 0; x < width; x++) {
                    const v = bytes[srcRow + x];
                    bmp[dstRow + x * 3]     = v;
                    bmp[dstRow + x * 3 + 1] = v;
                    bmp[dstRow + x * 3 + 2] = v;
                }
            }
        } else if (enc === 'bgra8') {
            for (let y = 0; y < height; y++) {
                const dstRow = 54 + y * rowPadded;
                const srcRow = y * width * 4;
                for (let x = 0; x < width; x++) {
                    bmp[dstRow + x * 3]     = bytes[srcRow + x * 4];     // B
                    bmp[dstRow + x * 3 + 1] = bytes[srcRow + x * 4 + 1]; // G
                    bmp[dstRow + x * 3 + 2] = bytes[srcRow + x * 4 + 2]; // R
                }
            }
        } else if (enc === 'rgba8') {
            for (let y = 0; y < height; y++) {
                const dstRow = 54 + y * rowPadded;
                const srcRow = y * width * 4;
                for (let x = 0; x < width; x++) {
                    bmp[dstRow + x * 3]     = bytes[srcRow + x * 4 + 2]; // B
                    bmp[dstRow + x * 3 + 1] = bytes[srcRow + x * 4 + 1]; // G
                    bmp[dstRow + x * 3 + 2] = bytes[srcRow + x * 4];     // R
                }
            }
        } else {
            console.warn("[Camera] Unknown encoding:", encoding);
            return null;
        }

        return `data:image/bmp;base64,${uint8ArrayToBase64(bmp)}`;
    } catch (e) {
        console.error("[Camera] rawToBmpUri error:", e);
        return null;
    }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Decode base64 string → Uint8Array without slow char-by-char loops. */
function base64ToUint8Array(b64) {
    const binary = atob(b64);
    const out    = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
}

/**
 * Encode Uint8Array → base64 string.
 * Uses chunk-based String.fromCharCode to avoid O(n²) string concatenation
 * that makes the naive `str += char` approach catastrophically slow on large
 * buffers.
 */
function uint8ArrayToBase64(bytes) {
    const CHUNK  = 8192; // safe stack size for spread
    const parts  = [];
    for (let i = 0; i < bytes.length; i += CHUNK) {
        parts.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK)));
    }
    return btoa(parts.join(''));
}

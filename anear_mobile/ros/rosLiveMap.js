import { useEffect, useRef, useState } from "react";

/**
 * useLiveMap
 * Subscribes to /map_image_base64 and updates state on every incoming frame.
 * Also publishes to /request_map_snapshot on connect in case the node only
 * publishes on demand.
 */
export function useLiveMap(ROBOT_IP) {
    const ws = useRef(null);
    const [mapImageBase64, setMapImageBase64] = useState(null);
    const [connected, setConnected] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);

    useEffect(() => {
        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);

        ws.current.onopen = () => {
            console.log("[LiveMap] Connected to ROS");
            setConnected(true);

            ws.current.send(JSON.stringify({
                op: 'subscribe',
                topic: '/map_image_base64',
                type: 'std_msgs/String',
            }));

            // Nudge the node to publish immediately on connect
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic: '/request_map_snapshot',
                msg: { data: 'true' },
            }));
        };

        ws.current.onmessage = (event) => {
            try {
                const parsed = JSON.parse(event.data);
                if (parsed.topic === '/map_image_base64' && parsed.msg?.data) {
                    const clean = parsed.msg.data.replace(/\s/g, '');
                    setMapImageBase64(clean);
                    setLastUpdated(new Date());
                }
            } catch (e) {
                console.error("[LiveMap] Message parse error:", e);
            }
        };

        ws.current.onclose = () => {
            setConnected(false);
            console.log("[LiveMap] Disconnected");
        };

        ws.current.onerror = (e) => {
            console.error("[LiveMap] WebSocket error:", e.message);
        };

        return () => {
            ws.current?.close();
        };
    }, [ROBOT_IP]);

    return { mapImageBase64, connected, lastUpdated };
}

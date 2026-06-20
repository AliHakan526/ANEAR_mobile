import { useCallback, useEffect, useRef, useState } from "react";

export function useMapROS(ROBOT_IP) {
    const ws = useRef(null);
    const [mapImageBase64, setMapImageBase64] = useState(null);
    const [mapTimedOut, setMapTimedOut] = useState(false);
    const hasReceivedMap = useRef(false);
    const timeoutRef = useRef(null);

    // ── Shared message handler (used by both initial connect and retry) ──────
    const attachMessageHandler = (socket) => {
        socket.onmessage = (event) => {
            const parsed = JSON.parse(event.data);
            if (parsed.topic === '/map_image_base64' && !hasReceivedMap.current) {
                console.log("--- BASE64 DIAGNOSTIC ---");
                console.log("Length:", parsed.msg.data.length);
                console.log("First 40 chars:", parsed.msg.data.substring(0, 40));

                const cleanBase64 = parsed.msg.data.replace(/\s/g, '');
                setMapImageBase64(cleanBase64);
                setMapTimedOut(false);
                clearTimeout(timeoutRef.current);
                hasReceivedMap.current = true;

                socket.send(JSON.stringify({ op: 'unsubscribe', topic: '/map_image_base64' }));
                console.log("Map snapshot received and frozen. Unsubscribed from map feed.");
            }
        };
    };

    useEffect(() => {
        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);

        ws.current.onopen = () => {
            console.log("Map Editor is connected to ROS");
            setMapTimedOut(false);

            ws.current.send(JSON.stringify({ op: 'advertise', topic: '/danger_zones', type: 'std_msgs/String' }));
            ws.current.send(JSON.stringify({ op: 'subscribe', topic: '/map_image_base64', type: 'std_msgs/String' }));

            // If the map image doesn't arrive within 10 seconds, show retry UI.
            // The ROS node may have already published the image before we subscribed.
            timeoutRef.current = setTimeout(() => {
                if (!hasReceivedMap.current) {
                    console.warn("Map image not received within 10s — showing retry UI.");
                    setMapTimedOut(true);
                }
            }, 10000);
        };

        attachMessageHandler(ws.current);

        return () => {
            clearTimeout(timeoutRef.current);
            if (ws.current) ws.current.close();
        };
    }, [ROBOT_IP]);

    // ── Retry: close current socket, reconnect, re-subscribe ────────────────
    // Call from a Retry button. Useful when the ROS node published the map
    // before the app connected and won't publish again without a trigger.
    const retryMapFetch = useCallback(() => {
        clearTimeout(timeoutRef.current);
        hasReceivedMap.current = false;
        setMapImageBase64(null);
        setMapTimedOut(false);

        if (ws.current) ws.current.close();

        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);
        ws.current.onopen = () => {
            console.log("[Retry] Reconnected to ROS — requesting map image.");
            ws.current.send(JSON.stringify({ op: 'advertise', topic: '/danger_zones', type: 'std_msgs/String' }));
            ws.current.send(JSON.stringify({ op: 'subscribe', topic: '/map_image_base64', type: 'std_msgs/String' }));
            // Also signal the ROS node to re-publish, in case it waits for a trigger
            ws.current.send(JSON.stringify({ op: 'publish', topic: '/request_map_snapshot', msg: { data: 'true' } }));

            timeoutRef.current = setTimeout(() => {
                if (!hasReceivedMap.current) setMapTimedOut(true);
            }, 10000);
        };
        attachMessageHandler(ws.current);
    }, [ROBOT_IP]);

    // ── Send danger zones payload ────────────────────────────────────────────
    const sendDangerZones = useCallback((pathsData) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            const payload = JSON.stringify(pathsData);
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic: '/danger_zones',
                msg: { data: payload }
            }));
            console.log("Danger zones sent to robot successfully!");
        } else {
            console.warn("Cannot send danger zones: WebSocket is not open.");
        }
    }, []);

    return { mapImageBase64, mapTimedOut, sendDangerZones, retryMapFetch };
}
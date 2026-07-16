import { useEffect, useRef } from "react";

const PUBLISH_REPEAT_COUNT = 10;
const CLOSE_DELAY_MS = 250;

export function useParentActivation(ROBOT_IP, topic = '/parent_activation') {
    const ws = useRef(null);
    const closeTimerRef = useRef(null);

    useEffect(() => {
        const socket = new WebSocket(`ws://${ROBOT_IP}:9090`);
        ws.current = socket;

        const advertise = () => {
            socket.send(JSON.stringify({
                op: 'advertise',
                topic,
                type: 'std_msgs/Bool',
            }));
        };

        const publishRepeated = (value) => {
            const payload = JSON.stringify({
                op: 'publish',
                topic,
                msg: { data: value },
            });

            for (let i = 0; i < PUBLISH_REPEAT_COUNT; i++) {
                socket.send(payload);
            }
        };

        const publishFalseAndClose = () => {
            if (socket.readyState === WebSocket.OPEN) {
                publishRepeated(false);
                closeTimerRef.current = setTimeout(() => {
                    socket.close();
                }, CLOSE_DELAY_MS);
            } else {
                socket.close();
            }
        };

        socket.onopen = () => {
            console.log(`[ParentActivation] Connected — publishing true to ${topic}`);
            advertise();
            publishRepeated(true);
        };

        socket.onerror = (e) => {
            console.error("[ParentActivation] WebSocket error:", e.message);
        };

        return () => {
            clearTimeout(closeTimerRef.current);

            if (socket.readyState === WebSocket.CONNECTING) {
                socket.onopen = () => {
                    advertise();
                    publishRepeated(false);
                    closeTimerRef.current = setTimeout(() => {
                        socket.close();
                    }, CLOSE_DELAY_MS);
                };
                return;
            }

            publishFalseAndClose();
        };
    }, [ROBOT_IP, topic]);
}

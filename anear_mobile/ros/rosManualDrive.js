import { useCallback, useEffect, useRef } from "react";

/**
 * useManualDrive
 * Publishes geometry_msgs/Twist to a SEPARATE topic so it does not
 * conflict with existing navigation / obstacle-avoidance algorithms.
 *
 * Default topic: /cmd_vel_manual
 * Change `topic` prop when you wire it up to the real ROS node.
 */
export function useManualDrive(ROBOT_IP, topic = '/cmd_vel_manual') {
    const ws = useRef(null);
    const intervalRef = useRef(null);
    const currentVelocity = useRef({ x: 0, z: 0 });

    useEffect(() => {
        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);

        ws.current.onopen = () => {
            console.log(`[ManualDrive] Connected — publishing to ${topic}`);
            ws.current.send(JSON.stringify({
                op: 'advertise',
                topic,
                type: 'geometry_msgs/Twist',
            }));

            // Stream latest velocity at ~14 Hz while a key is held
            intervalRef.current = setInterval(() => {
                const { x, z } = currentVelocity.current;
                if (ws.current?.readyState === WebSocket.OPEN && (x !== 0 || z !== 0)) {
                    ws.current.send(JSON.stringify({
                        op: 'publish',
                        topic,
                        msg: {
                            linear: { x, y: 0, z: 0 },
                            angular: { x: 0, y: 0, z },
                        },
                    }));
                }
            }, 70);
        };

        return () => {
            clearInterval(intervalRef.current);
            ws.current?.close();
        };
    }, [ROBOT_IP, topic]);

    const publishTwist = useCallback((x, z) => {
        currentVelocity.current = { x, z };
        // Send immediately on press (no 70 ms delay)
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic,
                msg: {
                    linear: { x, y: 0, z: 0 },
                    angular: { x: 0, y: 0, z },
                },
            }));
        }
    }, [topic]);

    const stop = useCallback(() => {
        currentVelocity.current = { x: 0, z: 0 };
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic,
                msg: {
                    linear: { x: 0, y: 0, z: 0 },
                    angular: { x: 0, y: 0, z: 0 },
                },
            }));
        }
    }, [topic]);

    return { publishTwist, stop };
}

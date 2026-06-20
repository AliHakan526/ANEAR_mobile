import { useCallback, useEffect, useRef } from "react";

export function useROS(ROBOT_IP) {
    const ws = useRef(null);
    const intervalRef = useRef(null);
    const currentVelocity = useRef({ x: 0, z: 0 });

    useEffect(() => {
        ws.current = new WebSocket(`ws://${ROBOT_IP}:9090`);

        ws.current.onopen = () => {
            console.log("ROS'a bağlandı! 🚀");
            ws.current.send(JSON.stringify({
                op: 'advertise',
                topic: '/cmd_vel',
                type: 'geometry_msgs/Twist'
            }));

            // Start a continuous loop to stream the latest velocity every 100ms (10Hz)
            intervalRef.current = setInterval(() => {
                if (ws.current?.readyState === WebSocket.OPEN && (currentVelocity.current.x !== 0 || currentVelocity.current.z !== 0)) {
                    ws.current.send(JSON.stringify({
                        op: 'publish',
                        topic: '/cmd_vel',
                        msg: {
                            linear: { x: currentVelocity.current.x, y: 0, z: 0 },
                            angular: { x: 0, y: 0, z: currentVelocity.current.z }
                        }
                    }));
                }
            }, 70); // 100ms is standard for manual teleop
        };

        return () => {
            ws.current?.close();
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [ROBOT_IP]);

    // Update the velocity values—the interval loop handles the actual sending
    const publishTwist = useCallback((x, z) => {
        currentVelocity.current = { x, z };
        
        // Send immediately on initial press so there's no 100ms delay
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic: '/cmd_vel',
                msg: {
                    linear: { x, y: 0, z: 0 },
                    angular: { x: 0, y: 0, z: z }
                }
            }));
        }
    }, []);

    const stop = useCallback(() => {
        currentVelocity.current = { x: 0, z: 0 };
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                op: 'publish',
                topic: '/cmd_vel',
                msg: {
                    linear: { x: 0, y: 0, z: 0 },
                    angular: { x: 0, y: 0, z: 0 }
                }
            }));
        }
    }, []);

    return { publishTwist, stop };
}
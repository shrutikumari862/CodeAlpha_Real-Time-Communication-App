import React, { useEffect, useRef, useState } from "react";
import { useSocket } from "../providers/socket.jsx";

export default function Whiteboard({ roomId }) {
    const canvasRef = useRef(null);
    const { socket } = useSocket();
    const [isDrawing, setIsDrawing] = useState(false);
    const [color, setColor] = useState("#ec4899"); // Default Neon Pink

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        // Set initial canvas size
        canvas.width = 800;
        canvas.height = 600;
        ctx.lineCap = "round";
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;

        // Handle window resize (optional, for now fixed size)
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on("canvas-data", (data) => {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext("2d");
            const { x0, y0, x1, y1, color } = data;

            ctx.strokeStyle = color;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
            ctx.closePath();
            // Reset to local color?? No, keep context clean.
            // Actually we should restore local color for next local draw?
            // Or just set it before every draw.
        });

        return () => socket.off("canvas-data");
    }, [socket]);

    const startDrawing = (e) => {
        setIsDrawing(true);
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        ctx.beginPath(); // Reset path
    };

    const draw = (e) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // We need previous coordinates to draw a line. 
        // Logic: On mousedown, just set flag. On mousemove, draw from *last* pos to *current* pos?
        // Better: Track last position.

        // Let's rely on the "continuous" drawing approach:
        // But we need (x0, y0).
    };

    // Improved drawing logic with Refs for coordinates
    const lastPos = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e) => {
        setIsDrawing(true);
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        lastPos.current = {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    const handleMouseMove = (e) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const currentX = (e.clientX - rect.left) * scaleX;
        const currentY = (e.clientY - rect.top) * scaleY;

        // Draw locally
        ctx.lineWidth = 5;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(lastPos.current.x, lastPos.current.y);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        ctx.closePath();

        // Emit to server
        if (socket) {
            socket.emit("canvas-data", {
                roomId,
                x0: lastPos.current.x,
                y0: lastPos.current.y,
                x1: currentX,
                y1: currentY,
                color: color
            });
        }

        lastPos.current = { x: currentX, y: currentY };
    };

    const handleMouseUp = () => {
        setIsDrawing(false);
    };

    return (
        <div className="flex flex-col h-full bg-transparent relative">
            <div className="absolute top-2 left-2 flex gap-2 z-10 bg-slate-900/40 p-1 rounded-lg backdrop-blur-md border border-white/10">
                <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                />
                <button
                    onClick={() => {
                        const canvas = canvasRef.current;
                        const ctx = canvas.getContext("2d");
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                    }}
                    className="bg-red-500/80 hover:bg-red-600/80 text-white text-xs px-2 rounded transition-colors backdrop-blur-sm"
                >
                    Clear
                </button>
            </div>
            <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className="w-full h-full bg-transparent touch-none shadow-inner"
                style={{ cursor: "crosshair" }}
            />
        </div>
    );
}

import React, { useState, useEffect, useRef } from "react";
import { useSocket } from "../providers/socket.jsx";
import { useAuth } from "../providers/auth.jsx";

export default function Chat({ roomId }) {
    const { socket } = useSocket();
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (!socket) return;
        socket.on("receive-message", (data) => {
            setMessages((prev) => [...prev, data]);
        });
        return () => socket.off("receive-message");
    }, [socket]);

    const sendMessage = () => {
        if (input.trim() === "") return;
        const messageData = {
            roomId,
            message: input,
            sender: user.email,
            time: new Date().toLocaleTimeString(),
        };
        socket.emit("send-message", messageData);
        setMessages((prev) => [...prev, messageData]);
        setInput("");
    };

    return (
        <div className="flex flex-col h-full bg-transparent text-pink-50">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex flex-col ${msg.sender === user.email ? "items-end" : "items-start"}`}>
                        <div className={`max-w-[80%] rounded-lg px-3 py-2 ${msg.sender === user.email ? "bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white shadow-md shadow-pink-500/20" : "bg-black/40 border border-white/10 text-pink-50"}`}>
                            <span className="block text-sm break-all">{msg.message}</span>
                        </div>
                        <span className="text-xs text-pink-300/50 mt-1">{msg.sender === user.email ? "You" : msg.sender} • {msg.time}</span>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-3 bg-black/20 border-t border-pink-500/20 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 bg-black/40 border border-pink-500/30 text-pink-50 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-pink-500 backdrop-blur-sm placeholder-pink-200/30"
                />
                <button onClick={sendMessage} className="bg-pink-500 hover:bg-pink-600 text-white font-bold py-2 px-4 rounded-lg transition-colors shadow-lg shadow-pink-500/20">
                    Send
                </button>
            </div>
        </div>
    );
}

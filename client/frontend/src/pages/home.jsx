import React from "react";
import { useSocket } from "../providers/socket.jsx";
import { useAuth } from "../providers/auth.jsx";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [roomId, setRoomId] = useState("");

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  const handelJoinRoom = () => {
    socket.emit("join-room", { roomId, emailId: user?.email });
  };

  useEffect(() => {
    socket.on("joined-room", ({ roomId }) => {
      navigate(`/room/${roomId}`);
    });
    return () => {
      socket.off("joined-room");
    }
  }, [socket, navigate]);


  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="card w-full max-w-md text-center p-8">
        <h1 className="text-5xl font-light mb-8 text-purple-400  drop-shadow-md">
          Join a <span className="text-3xl text-pink-500 text-glow">Video Room</span>
        </h1>
        <div className="flex flex-col gap-4">
          <div className="text-left">
            <label className="block text-sm font-medium text-pink-800 mb-1">Room ID</label>
            <input
              type="text"
              className="input-field text-pink-800"
              placeholder="Enter Room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
            />
          </div>
          <button className="btn-primary w-full py-3 text-lg shadow-pink-500/20" onClick={handelJoinRoom}>
            Join Room
          </button>
        </div>
      </div>
    </div>
  );
}

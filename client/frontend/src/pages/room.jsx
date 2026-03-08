
import { useEffect, useCallback, useState, useRef } from "react";
import ReactPlayer from "react-player";
import { usePeer } from "../providers/peer.jsx";
import { useSocket } from "../providers/socket.jsx";
import { useAuth } from "../providers/auth.jsx";
import { useNavigate, useParams } from "react-router-dom";
import Chat from "../components/Chat.jsx";
import Whiteboard from "../components/Whiteboard.jsx";
import FileTransfer from "../components/FileTransfer.jsx";

export default function Room() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { createPeer, createOffer, createAnswer, setRemoteAnswer } = usePeer();
  const navigate = useNavigate();
  const { roomId } = useParams();

  const [myStream, setMyStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({}); // { emailId: stream }
  const peersRef = useRef({}); // { emailId: RTCPeerConnection }

  // Initialize local stream
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const getUserMediaStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setMyStream(stream);
      } catch (err) {
        console.error("Error accessing media devices.", err);
      }
    };
    getUserMediaStream();
  }, [user, navigate]);


  // Handle new user joining (We initiate call)
  const handleNewUserJoined = useCallback(async ({ emailId }) => {
    console.log("New user joined:", emailId);
    const peer = createPeer();
    peersRef.current[emailId] = peer;

    // Add local tracks to peer
    if (myStream) {
      myStream.getTracks().forEach(track => peer.addTrack(track, myStream));
    }

    // Handle ICE candidates
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", { to: emailId, candidate: event.candidate });
      }
    };

    // Handle remote stream
    peer.ontrack = (event) => {
      console.log("TRACK RECEIVED from:", emailId, event.streams[0]);
      const stream = event.streams[0];
      setRemoteStreams(prev => ({ ...prev, [emailId]: stream }));
    };

    const offer = await createOffer(peer);
    console.log("Sending offer to:", emailId);
    socket.emit("call-user", { emailId, offer });
  }, [createPeer, createOffer, socket, myStream]);

  // Handle incoming call (We answer)
  const handleIncomingCall = useCallback(async ({ from, offer }) => {
    console.log("Incoming call from:", from);
    const peer = createPeer();
    peersRef.current[from] = peer;

    if (myStream) {
      myStream.getTracks().forEach(track => peer.addTrack(track, myStream));
    }

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", { to: from, candidate: event.candidate });
      }
    };

    peer.ontrack = (event) => {
      console.log("TRACK RECEIVED from (incoming):", from, event.streams[0]);
      const stream = event.streams[0];
      setRemoteStreams(prev => ({ ...prev, [from]: stream }));
    };

    const answer = await createAnswer(peer, offer);
    console.log("Sending answer to:", from);
    socket.emit("call-accepted", { emailId: from, answer });
  }, [createPeer, createAnswer, socket, myStream]);

  // Handle call accepted (We set remote answer)
  const handleCallAccepted = useCallback(async ({ from, answer }) => {
    console.log("Call accepted by:", from);
    const peer = peersRef.current[from];
    if (peer) {
      await setRemoteAnswer(peer, answer);
      console.log("Remote answer set for:", from);
    } else {
      console.warn("Peer not found for call accepted:", from);
    }
  }, [setRemoteAnswer]);

  // Handle incoming ICE candidate
  const handleICECandidate = useCallback(async ({ from, candidate }) => {
    console.log("Received ICE candidate from:", from);
    const peer = peersRef.current[from];
    if (peer) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error("Error adding ice candidate", e);
      }
    } else {
      console.warn("Peer not found for ICE candidate:", from);
    }
  }, []);

  // Initial Join - Getting existing users
  const handleRoomJoined = useCallback(async ({ users }) => {
    console.log("Joined room, existing users:", users);
    // We do NOT initiate here if we assume connection on "user-joined"
    // Wait, if we are the new joiner, WE should initiate to avoid glare? 
    // Or wait for them to initiate?
    // My task plan said "Updated server to send list of participants".
    // Let's have the JOINER initiate calls to existing users.

    for (const email of users) {
      handleNewUserJoined({ emailId: email });
    }
  }, [handleNewUserJoined]);

  useEffect(() => {
    if (!user || !socket || !myStream) return;

    socket.on("user-joined", ({ emailId }) => {
      console.log("User joined room:", emailId);
    });
    socket.on("incoming-call", handleIncomingCall);
    socket.on("call-accepted", handleCallAccepted);
    socket.on("ice-candidate", handleICECandidate);

    socket.emit("join-room", { roomId, emailId: user.email });

    socket.on("joined-room", handleRoomJoined);

    return () => {
      socket.off("user-joined");
      socket.off("incoming-call", handleIncomingCall);
      socket.off("call-accepted", handleCallAccepted);
      socket.off("ice-candidate", handleICECandidate);
      socket.off("joined-room", handleRoomJoined);

      // Cleanup peers
      Object.values(peersRef.current).forEach(peer => peer.close());
      peersRef.current = {};
      setRemoteStreams({});
    }
  }, [socket, handleNewUserJoined, handleIncomingCall, handleCallAccepted, handleICECandidate, handleRoomJoined, roomId, user, myStream]);

  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const handleScreenShare = async () => {
    if (isScreenSharing) {
      // Stop screen share
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const videoTrack = stream.getVideoTracks()[0];

      Object.values(peersRef.current).forEach(peer => {
        const sender = peer.getSenders().find(s => s.track.kind === "video");
        if (sender) sender.replaceTrack(videoTrack);
      });

      setMyStream(stream);
      setIsScreenSharing(false);
    } else {
      // Start screen share
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const videoTrack = stream.getVideoTracks()[0];

        videoTrack.onended = () => {
          handleScreenShare(); // Handle built-in "Stop sharing" button
        };

        Object.values(peersRef.current).forEach(peer => {
          const sender = peer.getSenders().find(s => s.track.kind === "video");
          if (sender) sender.replaceTrack(videoTrack);
        });

        setMyStream(stream);
        setIsScreenSharing(true);
      } catch (e) {
        console.error("Failed to share screen", e);
      }
    }
  };

  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);

  const toggleAudio = () => {
    if (myStream) {
      const audioTrack = myStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (myStream) {
      const videoTrack = myStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoMuted(!videoTrack.enabled);
      }
    }
  };

  return (
    <div className="min-h-screen p-4 flex flex-col">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-light text-pink-500 flex items-center">
          <span className="text-pink-500 mr-2 drop-shadow-md">●</span> Room: {roomId}
        </h1>
        <div className="flex gap-3">
          <button
            onClick={toggleAudio}
            className={`p-3 rounded-lg font-semibold transition-all ${isAudioMuted ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' : 'bg-black/40 hover:bg-black/60 text-pink-400 border border-pink-500/30 shadow-lg shadow-pink-500/10'}`}
            title={isAudioMuted ? "Unmute Mic" : "Mute Mic"}
          >
            {isAudioMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>
          <button
            onClick={toggleVideo}
            className={`p-3 rounded-lg font-semibold transition-all ${isVideoMuted ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' : 'bg-black/40 hover:bg-black/60 text-pink-400 border border-pink-500/30 shadow-lg shadow-pink-500/10'}`}
            title={isVideoMuted ? "Turn Camera On" : "Turn Camera Off"}
          >
            {isVideoMuted ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
              </svg>
            )}
          </button>
          <button
            onClick={handleScreenShare}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${isScreenSharing ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' : 'bg-black/40 hover:bg-black/60 text-pink-400 border border-pink-500/30 shadow-lg shadow-pink-500/10'}`}
          >
            {isScreenSharing ? "Stop Sharing" : "Share Screen"}
          </button>
          <button
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Room Link Copied!");
            }}
            className="btn-primary"
          >
            Copy Link
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* Video Section (Takes 3/4 width on large screens) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            {/* My Video */}
            <div className="card p-2 relative overflow-hidden aspect-video flex items-center justify-center bg-black/40">
              <video
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover rounded-lg"
                ref={(video) => {
                  if (video && myStream) video.srcObject = myStream;
                }}
              />
              <div className="absolute bottom-3 left-3 bg-black/60 text-white px-2 py-1 rounded text-xs font-medium">You</div>
            </div>

            {/* Remote Videos */}
            {Object.entries(remoteStreams).map(([email, stream]) => (
              <div key={email} className="card p-2 relative overflow-hidden aspect-video flex items-center justify-center bg-black/40">
                <video
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover rounded-lg"
                  ref={(video) => {
                    if (video && stream) video.srcObject = stream;
                  }}
                />
                <div className="absolute bottom-3 left-3 bg-black/60 text-white px-2 py-1 rounded text-xs font-medium">{email}</div>
              </div>
            ))}
          </div>

           {/* Whiteboard Area (Below videos for now, or could be a modal) */}
           {/* <div className="card h-80 w-[50%] overflow-hidden flex flex-col">
            <h3 className="text-pink-400 text-sm font-semibold mb-2 uppercase tracking-wide text-glow">Whiteboard</h3>
            <div className="flex-1 overflow-hidden bg-white rounded-lg relative">
               We need to constrain the whiteboard size or make it responsive 
              <Whiteboard roomId={roomId} />
            </div>
          </div> */}
        </div> 

        {/* Sidebar (Chat & Files) */}
        

        <div className="lg:col-span-1 flex flex-col gap-4 h-full">
          <div className="card shrink-0">
            <h3 className="text-pink-400 text-sm font-semibold mb-2 uppercase tracking-wide text-glow">Files</h3>
            <FileTransfer roomId={roomId} />
          </div>
          <div className="card flex-1 flex flex-col min-h-0">
            <h3 className="text-pink-400 text-sm font-semibold mb-2 uppercase tracking-wide text-glow">Chat</h3>
            <div className="flex-1 overflow-hidden -mx-4 -mb-4">
              <Chat roomId={roomId} />
            </div>
          </div>
           <div className="card h-80 w-[100%] overflow-hidden flex flex-col">
            <h3 className="text-pink-400 text-sm font-semibold mb-2 uppercase tracking-wide text-glow">Whiteboard</h3>
            <div className="flex-1 overflow-hidden bg-white rounded-lg relative">
               {/* We need to constrain the whiteboard size or make it responsive  */}
              <Whiteboard roomId={roomId} />
            </div>
          </div>
        

          {/* <div className="card shrink-0">
            <h3 className="text-pink-400 text-sm font-semibold mb-2 uppercase tracking-wide text-glow">Files</h3>
            <FileTransfer roomId={roomId} />
          </div> */}
        </div>

      </div>
    </div>
  );
}

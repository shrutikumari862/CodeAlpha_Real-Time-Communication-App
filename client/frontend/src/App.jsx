import Home from "./pages/home.jsx";
import Room from "./pages/room.jsx";
import { Routes, Route } from "react-router-dom";
import { SocketProvider } from "./providers/socket.jsx";
import { PeerProvider } from "./providers/peer.jsx";
import { AuthProvider } from "./providers/auth.jsx";
import Login from "./pages/login.jsx";
import Register from "./pages/register.jsx";

function App() {
  return (
    <>
      <SocketProvider>
        <PeerProvider>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/room/:roomId" element={<Room />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Routes>
          </AuthProvider>
        </PeerProvider>
      </SocketProvider>
    </>
  );
}

export default App;

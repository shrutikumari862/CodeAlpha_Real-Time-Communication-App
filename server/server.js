import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import bodyparser from "body-parser";
import cors from "cors";
import authRouter from "./auth.js";

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all for now, restrict in production
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/auth", authRouter);



app.get("/", (req, res) => {
  res.send("<h1>Hello world</h1>");
});


const emailToSocketMapping = new Map();
const socketToEmailMapping = new Map();

io.on("connection", (socket) => {
  socket.on("join-room", (data) => {
    const { roomId, emailId } = data;
    console.log(`User ${emailId} joined room ${roomId}`);

    emailToSocketMapping.set(emailId, socket.id);
    socketToEmailMapping.set(socket.id, emailId);

    socket.join(roomId);

    // Get all other users in the room
    const clients = io.sockets.adapter.rooms.get(roomId);
    const usersInRoom = [];
    if (clients) {
      clients.forEach(clientId => {
        if (clientId !== socket.id) {
          const email = socketToEmailMapping.get(clientId);
          if (email) usersInRoom.push(email);
        }
      });
    }

    socket.emit("joined-room", { roomId, users: usersInRoom });
    socket.broadcast.to(roomId).emit("user-joined", { emailId });
  });

  socket.on("call-user", (data) => {
    const { emailId, offer } = data;
    const fromEmail = socketToEmailMapping.get(socket.id);
    const socketId = emailToSocketMapping.get(emailId);
    console.log(`Call from ${fromEmail} to ${emailId}`);
    if (socketId) io.to(socketId).emit("incoming-call", { from: fromEmail, offer });
  });

  socket.on("call-accepted", (data) => {
    const { emailId, answer } = data;
    const fromEmail = socketToEmailMapping.get(socket.id);
    const socketId = emailToSocketMapping.get(emailId);
    console.log(`Call accepted by ${fromEmail} for ${emailId}`);
    if (socketId) io.to(socketId).emit("call-accepted", { from: fromEmail, answer });
  });

  socket.on("ice-candidate", ({ to, candidate }) => {
    console.log(`ICE candidate from ${socketToEmailMapping.get(socket.id)} to ${to}`);
    const fromEmail = socketToEmailMapping.get(socket.id);
    const socketId = emailToSocketMapping.get(to);
    if (socketId) {
      io.to(socketId).emit("ice-candidate", { from: fromEmail, candidate });
    }
  });

  socket.on("send-message", (data) => {
    const { roomId, message, sender, time } = data;
    // Broadcast to everyone else in the room
    socket.broadcast.to(roomId).emit("receive-message", { message, sender, time });
  });
  socket.on("canvas-data", (data) => {
    const { roomId } = data;
    socket.broadcast.to(roomId).emit("canvas-data", data);
  });
  socket.on("send-file", (data) => {
    const { roomId, fileName, fileType, fileData } = data;
    const sender = socketToEmailMapping.get(socket.id);
    socket.broadcast.to(roomId).emit("receive-file", { fileName, fileType, fileData, sender });
  });
});



server.listen(3000, () => {
  console.log("server running at http://localhost:3000");
});



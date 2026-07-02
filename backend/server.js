require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const friendRoutes = require("./routes/friends");
const messageRoutes = require("./routes/messages");
const initSocket = require("./socket/socketHandler");

const app = express();
const server = http.createServer(app);

const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

const io = new Server(server, {
  cors: { origin: clientUrl, credentials: true },
});

// tracks userId -> socketId for whoever is currently connected
const onlineUsers = new Map();
app.set("io", io);
app.set("onlineUsers", onlineUsers);

app.use(cors({ origin: clientUrl, credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/messages", messageRoutes);

initSocket(io, onlineUsers);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});

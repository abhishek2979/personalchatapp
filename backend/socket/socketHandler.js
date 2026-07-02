const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Message = require("../models/Message");

function initSocket(io, onlineUsers) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("No token"));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = payload.id;
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    onlineUsers.set(socket.userId, socket.id);
    socket.broadcast.emit("presence_update", { userId: socket.userId, online: true });

    socket.on("send_message", async ({ toFriendId, text }, callback) => {
      try {
        if (!text || !text.trim()) return;

        const receiver = await User.findOne({ friendId: toFriendId.toUpperCase() });
        if (!receiver) return callback?.({ error: "Recipient not found" });

        const sender = await User.findById(socket.userId);
        if (!sender.friends.includes(receiver._id)) {
          return callback?.({ error: "You're not friends with this user" });
        }

        const conversationId = Message.buildConversationId(socket.userId, receiver._id);
        const message = await Message.create({
          sender: socket.userId,
          receiver: receiver._id,
          conversationId,
          text: text.trim(),
        });

        const payload = {
          _id: message._id,
          sender: socket.userId,
          receiver: receiver._id.toString(),
          text: message.text,
          createdAt: message.createdAt,
          conversationId,
        };

        callback?.({ message: payload });

        const receiverSocket = onlineUsers.get(receiver._id.toString());
        if (receiverSocket) {
          io.to(receiverSocket).emit("receive_message", payload);
        }
      } catch (err) {
        console.error("send_message error:", err.message);
        callback?.({ error: "Message could not be sent" });
      }
    });

    socket.on("mark_read", async ({ friendId }) => {
      const friend = await User.findOne({ friendId: friendId?.toUpperCase() });
      if (!friend) return;
      const conversationId = Message.buildConversationId(socket.userId, friend._id);
      await Message.updateMany(
        { conversationId, receiver: socket.userId, read: false },
        { $set: { read: true } }
      );
      const friendSocket = onlineUsers.get(friend._id.toString());
      if (friendSocket) {
        io.to(friendSocket).emit("messages_read", { by: socket.userId });
      }
    });

    socket.on("react_message", async ({ messageId, emoji }) => {
      const message = await Message.findById(messageId);
      if (!message) return;

      const existing = message.reactions.find((r) => r.user.toString() === socket.userId);
      if (existing) {
        existing.emoji = emoji;
      } else {
        message.reactions.push({ user: socket.userId, emoji });
      }
      await message.save();

      const otherId =
        message.sender.toString() === socket.userId
          ? message.receiver.toString()
          : message.sender.toString();
      const otherSocket = onlineUsers.get(otherId);
      const payload = { messageId, reactions: message.reactions };
      if (otherSocket) io.to(otherSocket).emit("reaction_updated", payload);
      socket.emit("reaction_updated", payload);
    });

    socket.on("typing", ({ toFriendId }) => {
      User.findOne({ friendId: toFriendId?.toUpperCase() }).then((receiver) => {
        if (!receiver) return;
        const receiverSocket = onlineUsers.get(receiver._id.toString());
        if (receiverSocket) {
          io.to(receiverSocket).emit("typing", { from: socket.userId });
        }
      });
    });

    socket.on("disconnect", async () => {
      onlineUsers.delete(socket.userId);
      await User.findByIdAndUpdate(socket.userId, { lastSeen: new Date() });
      socket.broadcast.emit("presence_update", { userId: socket.userId, online: false });
    });
  });
}

module.exports = initSocket;

const express = require("express");
const Message = require("../models/Message");
const User = require("../models/User");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/:friendId", async (req, res) => {
  const me = await User.findById(req.userId);
  const friend = await User.findOne({ friendId: req.params.friendId.toUpperCase() });
  if (!friend) return res.status(404).json({ message: "User not found" });

  if (!me.friends.includes(friend._id)) {
    return res.status(403).json({ message: "You're not friends with this user yet" });
  }

  const conversationId = Message.buildConversationId(req.userId, friend._id);
  const messages = await Message.find({ conversationId })
    .sort({ createdAt: 1 })
    .limit(200);

  await Message.updateMany(
    { conversationId, receiver: req.userId, read: false },
    { $set: { read: true } }
  );

  res.json({ messages, friend: friend.toSafeObject() });
});

module.exports = router;

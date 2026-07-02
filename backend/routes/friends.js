const express = require("express");
const User = require("../models/User");
const FriendRequest = require("../models/FriendRequest");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// look up someone by their unique friend id before sending a request
router.get("/lookup/:friendId", async (req, res) => {
  const friendId = req.params.friendId.trim().toUpperCase();
  const user = await User.findOne({ friendId }).select("username friendId avatarColor");
  if (!user) return res.status(404).json({ message: "No user found with that friend ID" });
  if (user._id.toString() === req.userId) {
    return res.status(400).json({ message: "That's your own friend ID" });
  }
  res.json({ user });
});

router.post("/request", async (req, res) => {
  try {
    const { friendId } = req.body;
    if (!friendId) return res.status(400).json({ message: "Friend ID is required" });

    const target = await User.findOne({ friendId: friendId.trim().toUpperCase() });
    if (!target) return res.status(404).json({ message: "No user found with that friend ID" });
    if (target._id.toString() === req.userId) {
      return res.status(400).json({ message: "You can't add yourself" });
    }

    const me = await User.findById(req.userId);
    if (me.friends.includes(target._id)) {
      return res.status(409).json({ message: "You're already friends" });
    }

    const existing = await FriendRequest.findOne({
      $or: [
        { from: req.userId, to: target._id },
        { from: target._id, to: req.userId },
      ],
      status: "pending",
    });
    if (existing) {
      return res.status(409).json({ message: "A pending request already exists between you two" });
    }

    const request = await FriendRequest.create({ from: req.userId, to: target._id });
    const populated = await request.populate("from to", "username friendId avatarColor");

    const io = req.app.get("io");
    const onlineUsers = req.app.get("onlineUsers");
    const targetSocket = onlineUsers.get(target._id.toString());
    if (targetSocket) {
      io.to(targetSocket).emit("friend_request_received", populated);
    }

    res.status(201).json({ request: populated });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A request already exists between you two" });
    }
    console.error(err);
    res.status(500).json({ message: "Could not send friend request" });
  }
});

router.get("/requests", async (req, res) => {
  const incoming = await FriendRequest.find({ to: req.userId, status: "pending" }).populate(
    "from",
    "username friendId avatarColor"
  );
  const outgoing = await FriendRequest.find({ from: req.userId, status: "pending" }).populate(
    "to",
    "username friendId avatarColor"
  );
  res.json({ incoming, outgoing });
});

router.post("/requests/:id/accept", async (req, res) => {
  const request = await FriendRequest.findById(req.params.id);
  if (!request || request.to.toString() !== req.userId) {
    return res.status(404).json({ message: "Request not found" });
  }
  if (request.status !== "pending") {
    return res.status(400).json({ message: "This request was already handled" });
  }

  request.status = "accepted";
  await request.save();

  await User.findByIdAndUpdate(request.from, { $addToSet: { friends: request.to } });
  await User.findByIdAndUpdate(request.to, { $addToSet: { friends: request.from } });

  const me = await User.findById(req.userId).select("username friendId avatarColor");

  const io = req.app.get("io");
  const onlineUsers = req.app.get("onlineUsers");
  const requesterSocket = onlineUsers.get(request.from.toString());
  if (requesterSocket) {
    io.to(requesterSocket).emit("friend_request_accepted", { by: me });
  }

  res.json({ message: "Friend request accepted" });
});

router.post("/requests/:id/reject", async (req, res) => {
  const request = await FriendRequest.findById(req.params.id);
  if (!request || request.to.toString() !== req.userId) {
    return res.status(404).json({ message: "Request not found" });
  }
  request.status = "rejected";
  await request.save();
  res.json({ message: "Friend request rejected" });
});

router.get("/", async (req, res) => {
  const me = await User.findById(req.userId).populate(
    "friends",
    "username friendId avatarColor lastSeen"
  );
  const onlineUsers = req.app.get("onlineUsers");
  const friends = me.friends.map((f) => ({
    ...f.toObject(),
    online: onlineUsers.has(f._id.toString()),
  }));
  res.json({ friends });
});

router.delete("/:friendId", async (req, res) => {
  const target = await User.findOne({ friendId: req.params.friendId.toUpperCase() });
  if (!target) return res.status(404).json({ message: "User not found" });

  await User.findByIdAndUpdate(req.userId, { $pull: { friends: target._id } });
  await User.findByIdAndUpdate(target._id, { $pull: { friends: req.userId } });

  const io = req.app.get("io");
  const onlineUsers = req.app.get("onlineUsers");
  const targetSocket = onlineUsers.get(target._id.toString());
  if (targetSocket) {
    io.to(targetSocket).emit("friend_removed", { by: req.userId });
  }

  res.json({ message: "Friend removed" });
});

module.exports = router;

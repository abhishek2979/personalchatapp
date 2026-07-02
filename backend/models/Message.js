const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // conversationId is just the two user ids sorted and joined, makes lookups fast
    conversationId: { type: String, required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 4000 },
    read: { type: Boolean, default: false },
    reactions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        emoji: { type: String },
      },
    ],
  },
  { timestamps: true }
);

messageSchema.statics.buildConversationId = (idA, idB) => {
  return [idA.toString(), idB.toString()].sort().join("_");
};

module.exports = mongoose.model("Message", messageSchema);

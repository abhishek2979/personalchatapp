const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { customAlphabet } = require("nanoid");

// friend IDs look like AB3K9F2Q - no confusing chars like 0/O or 1/I
const genId = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    friendId: {
      type: String,
      required: true,
      unique: true,
    },
    avatarColor: {
      type: String,
      default: () => {
        const colors = ["#F97362", "#4E9F3D", "#3E7CB1", "#8E5572", "#D9A441", "#5B5F97"];
        return colors[Math.floor(Math.random() * colors.length)];
      },
    },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.statics.generateFriendId = async function () {
  let id;
  let exists = true;
  while (exists) {
    id = genId();
    exists = await this.exists({ friendId: id });
  }
  return id;
};

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    username: this.username,
    email: this.email,
    friendId: this.friendId,
    avatarColor: this.avatarColor,
    lastSeen: this.lastSeen,
  };
};

module.exports = mongoose.model("User", userSchema);

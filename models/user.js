const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: String,

  email: String,

  password: String,

  bio: {
    type: String,
    default: "",
  },

  profileImage: {
    type: String,
    default: "",
  },

  isPublic: {
    type: Boolean,
    default: true,
  },

  followers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  following: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],

  savedPosts: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
    },
  ],
});

const getId = (value) => {
  return value && value._id ? value._id : value;
};

const hasId = (ids, userId) => {
  const targetId = getId(userId);

  if (!targetId) {
    return false;
  }

  return (ids || []).some((id) => {
    const currentId = getId(id);

    return currentId && currentId.equals(targetId);
  });
};

userSchema.methods.isFollowing = function (userId) {
  return hasId(this.following, userId);
};

userSchema.methods.canChatWith = function (otherUser) {
  if (!otherUser || this._id.equals(otherUser._id)) {
    return false;
  }

  if (otherUser.isPublic !== false) {
    return true;
  }

  return this.isFollowing(otherUser._id) && hasId(otherUser.following, this._id);
};

module.exports = mongoose.model("User", userSchema);

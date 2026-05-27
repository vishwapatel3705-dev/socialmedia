const Message = require("../models/message");
const User = require("../models/user");
const mongoose = require("mongoose");

const findUserByKey = async (key) => {
  if (mongoose.Types.ObjectId.isValid(key)) {
    return User.findById(key);
  }

  return User.findOne({ username: key });
};

exports.getChatList = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);

    if (!currentUser) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    const users = await User.find({
      _id: { $ne: currentUser._id },
    }).sort({ username: 1 });

    const chatUsers = users.filter((user) => {
      return currentUser.canChatWith(user);
    });

    const chatSummaries = await Promise.all(
      chatUsers.map(async (user) => {
        const latestMessage = await Message.findOne({
          $or: [
            { sender: currentUser._id, receiver: user._id },
            { sender: user._id, receiver: currentUser._id },
          ],
        }).sort({ createdAt: -1 });

        return {
          user,
          latestMessage,
        };
      })
    );

    res.render("chats", {
      chatSummaries,
      pageTitle: "Chat",
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load chats");
  }
};

exports.getChat = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const otherUser = await findUserByKey(req.params.userId);

    if (!otherUser) {
      return res.status(404).send("User not found");
    }

    if (!currentUser || !currentUser.canChatWith(otherUser)) {
      return res.status(403).send("Private chats are available when you both follow each other");
    }

    const messages = await Message.find({
      $or: [
        { sender: currentUser._id, receiver: otherUser._id },
        { sender: otherUser._id, receiver: currentUser._id },
      ],
    }).sort({ createdAt: 1 });

    res.render("chat", {
      otherUser,
      messages,
      pageTitle: `Chat with ${otherUser.username}`,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load chat");
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const text = req.body.text ? req.body.text.trim() : "";
    const currentUser = await User.findById(req.user._id);
    const otherUser = await findUserByKey(req.params.userId);

    if (!otherUser) {
      return res.status(404).send("User not found");
    }

    if (!currentUser || !currentUser.canChatWith(otherUser)) {
      return res.status(403).send("Private chats are available when you both follow each other");
    }

    if (text) {
      await Message.create({
        sender: currentUser._id,
        receiver: otherUser._id,
        text,
      });
    }

    res.redirect(`/chatbox/${otherUser.username}`);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not send message");
  }
};

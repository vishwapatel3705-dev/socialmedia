const Post = require("../models/post");
const User = require("../models/user");
const mongoose = require("mongoose");

const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const canCommentOnPost = (currentUser, post) => {
  if (!currentUser || !post || !post.user) {
    return false;
  }

  if (post.user._id.equals(currentUser._id)) {
    return true;
  }

  if (post.user.isPublic !== false) {
    return true;
  }

  return currentUser.canChatWith(post.user);
};

const isSavedByCurrentUser = (currentUser, postId) => {
  if (!currentUser || !postId) {
    return false;
  }

  return (currentUser.savedPosts || []).some((id) => id.equals(postId));
};

const decoratePost = (post, currentUser) => {
  return {
    ...post.toObject(),
    canComment: canCommentOnPost(currentUser, post),
    canSave: post.user && post.user.isPublic !== false,
    isSaved: isSavedByCurrentUser(currentUser, post._id),
  };
};

exports.getMyProfile = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : req.cookies.userId;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    const user = await User.findById(userId);

    if (!user) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    await renderProfile(req, res, user);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load your profile");
  }
};

exports.getProfile = async (req, res) => {
  try {
    const profileUser = await User.findById(req.params.id);

    await renderProfile(req, res, profileUser);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load profile");
  }
};

exports.getProfileByUsername = async (req, res) => {
  try {
    const profileUser = await User.findOne({ username: req.params.username });

    await renderProfile(req, res, profileUser);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load profile");
  }
};

const renderProfile = async (req, res, profileUser) => {
  try {
    if (!profileUser) {
      return res.status(404).send("User not found");
    }

    const loggedInUserId = mongoose.Types.ObjectId.isValid(req.cookies.userId)
      ? req.cookies.userId
      : null;
    const followers = profileUser.followers || [];
    const isProfilePublic = profileUser.isPublic !== false;
    const isOwner = loggedInUserId && profileUser._id.equals(loggedInUserId);
    const isFollowing = followers.some((id) => {
      return loggedInUserId && id.equals(loggedInUserId);
    });
    const loggedInUser = loggedInUserId ? await User.findById(loggedInUserId) : null;
    const canChat = loggedInUser ? loggedInUser.canChatWith(profileUser) : false;
    const canViewProfile = isProfilePublic || isOwner || isFollowing;

    let posts = [];
    let savedPosts = [];

    if (canViewProfile) {
      posts = await Post.find({ user: profileUser._id })
        .populate("user")
        .sort({ createdAt: -1 });
      posts = posts.map((post) => {
        return decoratePost(post, loggedInUser || profileUser);
      });
    }

    if (isOwner && loggedInUser) {
      savedPosts = await Post.find({
        _id: { $in: loggedInUser.savedPosts || [] },
      })
        .populate("user")
        .sort({ createdAt: -1 });

      savedPosts = savedPosts
        .filter((post) => post.user && post.user.isPublic !== false)
        .map((post) => decoratePost(post, loggedInUser));
    }

    res.render("profile", {
      profileUser,
      posts,
      savedPosts,
      isOwner,
      isFollowing,
      canChat,
      canViewProfile,
      isProfilePublic,
      pageTitle: `${profileUser.username}'s Profile`,
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load profile");
  }
};

exports.followProfile = async (req, res) => {
  try {
    const profileUser = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!profileUser || !currentUser) {
      return res.status(404).send("User not found");
    }

    if (profileUser._id.equals(currentUser._id)) {
      return res.redirect(`/u/${profileUser.username}`);
    }

    const alreadyFollowing = profileUser.followers.some((id) => {
      return id.equals(currentUser._id);
    });

    if (alreadyFollowing) {
      profileUser.followers.pull(currentUser._id);
      currentUser.following.pull(profileUser._id);
    } else {
      profileUser.followers.push(currentUser._id);
      currentUser.following.push(profileUser._id);
    }

    await profileUser.save();
    await currentUser.save();

    res.redirect(`/u/${profileUser.username}`);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not update follow status");
  }
};

exports.searchProfiles = async (req, res) => {
  try {
    const query = req.query.q ? req.query.q.trim() : "";
    let users = [];

    if (query) {
      users = await User.find({
        isPublic: { $ne: false },
        username: { $regex: escapeRegex(query), $options: "i" },
      }).sort({ username: 1 });
    }

    res.render("index", {
      posts: [],
      users,
      query,
      pageTitle: "Search Results",
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not search profiles");
  }
};

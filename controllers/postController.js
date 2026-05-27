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

const canSavePost = (post) => {
  return post && post.user && post.user.isPublic !== false;
};

exports.getAllPosts = async (req, res) => {
  try {
    const query = req.query.q ? req.query.q.trim() : "";
    let users = [];

    if (query) {
      users = await User.find({
        isPublic: { $ne: false },
        username: { $regex: escapeRegex(query), $options: "i" },
      }).sort({ username: 1 });
    }

    const allPosts = await Post.find().populate("user").sort({ createdAt: -1 });
    const posts = allPosts.filter((post) => {
      return post.user && (post.user.isPublic !== false || canCommentOnPost(req.user, post));
    }).map((post) => {
      return {
        ...post.toObject(),
        canComment: canCommentOnPost(req.user, post),
        canSave: canSavePost(post),
        isSaved: isSavedByCurrentUser(req.user, post._id),
      };
    });

    res.render("index", {
      posts,
      users,
      query,
      pageTitle: "Feed",
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load posts");
  }
};

exports.getNewForm = (req, res) => {
  res.render("new", {
    pageTitle: "Create Post",
  });
};

exports.createPost = async (req, res) => {
  try {
    const { caption } = req.body;

    const image = req.file ? req.file.filename : null;

    await Post.create({
      caption,
      image,
      user: req.user._id,
    });

    res.redirect("/posts");
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not create post");
  }
};

exports.getSinglePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("user")
      .populate("comments.user");

    if (!post) {
      return res.status(404).send("Post not found");
    }

    const isOwner = req.cookies.userId && post.user._id.equals(req.cookies.userId);
    const isProfilePublic = post.user.isPublic !== false;
    const currentUser =
      req.cookies.userId && mongoose.Types.ObjectId.isValid(req.cookies.userId)
        ? await User.findById(req.cookies.userId)
        : null;
    const canComment = canCommentOnPost(currentUser, post);

    if (!isProfilePublic && !isOwner && !canComment) {
      return res.status(403).send("This post belongs to a private profile");
    }

    res.render("show", {
      post,
      isOwner,
      isProfilePublic,
      canComment,
      canSave: canSavePost(post),
      isSaved: isSavedByCurrentUser(currentUser, post._id),
      pageTitle: "Post",
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not load post");
  }
};

exports.savePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("user");

    if (!post) {
      return res.status(404).send("Post not found");
    }

    if (!canSavePost(post)) {
      return res.status(403).send("Only posts from public profiles can be saved");
    }

    const currentUser = await User.findById(req.user._id);

    if (!currentUser) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    const alreadySaved = isSavedByCurrentUser(currentUser, post._id);

    if (alreadySaved) {
      currentUser.savedPosts.pull(post._id);
    } else {
      currentUser.savedPosts.push(post._id);
    }

    await currentUser.save();

    if (req.headers.accept && req.headers.accept.includes("application/json")) {
      return res.json({
        saved: !alreadySaved,
      });
    }

    res.redirect(req.get("Referer") || "/posts");
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not update saved post");
  }
};

exports.addComment = async (req, res) => {
  try {
    const text = req.body.text ? req.body.text.trim() : "";

    if (!text) {
      return res.redirect(`/posts/${req.params.id}`);
    }

    const post = await Post.findById(req.params.id).populate("user");

    if (!post) {
      return res.status(404).send("Post not found");
    }

    if (!canCommentOnPost(req.user, post)) {
      return res.status(403).send("You can comment on public posts, or private posts when you both follow each other");
    }

    post.comments.push({
      user: req.user._id,
      text,
    });

    await post.save();

    res.redirect(`/posts/${post._id}`);
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not add comment");
  }
};

exports.likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).send("Post not found");
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some((id) => id.equals(userId));

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();

    if (req.headers.accept && req.headers.accept.includes("application/json")) {
      return res.json({
        likesCount: post.likes.length,
        liked: !alreadyLiked,
      });
    }

    res.redirect("/posts");
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not like post");
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!post) {
      return res.status(404).send("Post not found or you do not own it");
    }

    res.redirect("/profile");
  } catch (err) {
    console.log(err);
    res.status(500).send("Could not delete post");
  }
};

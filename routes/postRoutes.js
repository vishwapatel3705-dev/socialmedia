const express = require("express");

const router = express.Router();

const authController = require("../controllers/authController");

const postController = require("../controllers/postController");

const profileController = require("../controllers/profileController");

const chatController = require("../controllers/chatController");

const upload = require("../config/multer");

const isLoggedIn = require("../middleware/auth");

// HOME ROUTE

router.get("/", (req, res) => {
  if (!req.cookies.userId) {
    return res.redirect("/signin");
  }

  return res.redirect("/posts");
});

// AUTH ROUTES

router.get("/signup", (req, res) => {
  res.render("signup", {
    pageTitle: "Signup",
  });
});

router.get("/signin", (req, res) => {
  res.render("signin", {
    pageTitle: "Signin",
  });
});

router.post("/signup", upload.single("profileImage"), authController.signup);

router.post("/signin", authController.signin);

router.get("/logout", authController.logout);

// PUBLIC PROFILE ROUTES

router.get("/profile", profileController.getMyProfile);

router.get("/profiles", profileController.getMyProfile);

router.get("/u/:username", profileController.getProfileByUsername);

router.get("/users/:id", profileController.getProfile);

router.get("/user/:username", (req, res) => {
  res.redirect(`/u/${req.params.username}`);
});

router.get("/profile/:username", (req, res) => {
  res.redirect(`/u/${req.params.username}`);
});

router.get("/profiles/:username", (req, res) => {
  res.redirect(`/u/${req.params.username}`);
});

router.get("/posts/profile", profileController.getMyProfile);

router.get("/posts/profiles", profileController.getMyProfile);

router.get("/posts/:id", postController.getSinglePost);

// PROTECTED ROUTES

router.use(isLoggedIn);

router.get("/search", (req, res) => {
  const query = req.query.q || "";

  res.redirect(`/posts?q=${encodeURIComponent(query)}`);
});

// PROFILE ROUTES

router.post("/users/:id/follow", profileController.followProfile);

// CHAT ROUTES

router.get("/chat", (req, res) => {
  res.redirect("/chatbox");
});

router.get("/chat/:userId", (req, res) => {
  res.redirect(`/chatbox/${req.params.userId}`);
});

router.get("/chatbox/:userId", (req, res) => {
  chatController.getChat(req, res);
});

router.get("/chatbox", (req, res) => {
  chatController.getChatList(req, res);
});

router.get("/messages", (req, res) => {
  res.redirect("/chatbox");
});

router.get("/messages/:userId", (req, res) => {
  res.redirect(`/chatbox/${req.params.userId}`);
});

router.get("/chats", (req, res) => {
  res.redirect("/chatbox");
});

router.get("/chats/:userId", (req, res) => {
  res.redirect(`/chatbox/${req.params.userId}`);
});

router.post("/chats/:userId", (req, res) => {
  req.params.userId = req.params.userId;
  chatController.sendMessage(req, res);
});

router.post("/chatbox/:userId", chatController.sendMessage);

// ALL POSTS

router.get("/posts", postController.getAllPosts);

// CREATE POST PAGE

router.get("/new", postController.getNewForm);

// CREATE POST

router.post("/posts", upload.single("image"), postController.createPost);

// LIKE POST

router.post("/posts/:id/like", postController.likePost);

// SAVE POST

router.post("/posts/:id/save", postController.savePost);

// COMMENT ON POST

router.post("/posts/:id/comments", postController.addComment);

// DELETE POST

router.post("/posts/:id/delete", postController.deletePost);

module.exports = router;

const User = require("../models/user");
const bcrypt = require("bcrypt");

exports.signup = async (req, res) => {
  try {
    const { username, email, password, bio } = req.body;
    const isPublic = req.body.isPublic === "on";

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.send("User already exists with this email or username");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      bio,
      profileImage: req.file ? req.file.filename : "",
      isPublic,
    });

    res.cookie("userId", user._id, {
      httpOnly: true,
    });

    res.redirect("/posts");
  } catch (err) {
    console.log(err);
    res.status(500).send("Something went wrong during signup");
  }
};

exports.signin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.send("User not found");
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.send("Incorrect password");
    }

    res.cookie("userId", user._id, {
      httpOnly: true,
    });

    res.redirect("/posts");
  } catch (err) {
    console.log(err);
    res.status(500).send("Something went wrong during signin");
  }
};

exports.logout = (req, res) => {
  res.clearCookie("userId");
  res.redirect("/signin");
};

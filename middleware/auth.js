const User = require("../models/user");
const mongoose = require("mongoose");

module.exports = async (req, res, next) => {
  try {
    const userId = req.cookies.userId;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    const user = await User.findById(userId);

    if (!user) {
      res.clearCookie("userId");
      return res.redirect("/signin");
    }

    req.user = user;

    next();
  } catch (err) {
    console.log(err);

    res.redirect("/signin");
  }
};

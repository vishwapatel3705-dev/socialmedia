const express = require("express");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

const postRoutes = require(
  "./routes/postRoutes"
);
const profileController = require("./controllers/profileController");

dotenv.config();

const app = express();

const port = process.env.PORT || 4000;

app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});

app.use(express.static("public"));

app.use(cookieParser());

app.set("view engine", "ejs");

app.use((req, res, next) => {
  res.locals.userId = req.cookies ? req.cookies.userId : null;

  res.locals.pageTitle = "";

  next();
});

app.get("/profile", profileController.getMyProfile);
app.get("/profiles", profileController.getMyProfile);

app.use("/", postRoutes);

app.use((req, res) => {
  res.status(404).send("Page not found");
});

if (require.main === module) {
  connectDB();

  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

module.exports = app;

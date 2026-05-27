const express = require("express");
const app = express();
const postRoutes = require("./routes/postRoutes");

app.use((req, res, next) => {
  console.log("TESTSERVER:", req.method, req.url);
  next();
});

app.use("/", postRoutes);

app.listen(4401, () => {
  console.log("Test server running on 4401");
});

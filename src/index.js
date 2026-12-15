require("dotenv").config();
const express = require("express");
const morgan = require("morgan");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3001;

const routers = require("./routes");

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(morgan("combined"));
app.use(cors({ origin: "*" }));

app.use(routers);

app.get("/", (req, res) => {
  res.send({
    message: "Hallo 👋",
    status: "Server ready 🚀",
  });
});

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: true,
      message: "Ukuran gambar terlalu besar (maksimal 4 MB).",
    });
  }
  if (err) {
    return res.status(err.statusCode || 400).json({
      error: true,
      message: err.message || "Terjadi kesalahan pada server",
    });
  }
  next();
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

module.exports = app;

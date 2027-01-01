const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");

const ENV = path.join(__dirname, ".env");
const DIST = path.join(__dirname, "..", "frontend", "dist");

function loadEnv() {
  if (!fs.existsSync(ENV)) {
    const secret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(ENV, `PORT=4000\nMONGODB_URI=mongodb://127.0.0.1:27017/github_clone\nJWT_SECRET_KEY=${secret}\n`);
  }
  require("dotenv").config({ path: ENV, quiet: true });
  for (const key of ["MONGODB_URI", "JWT_SECRET_KEY"]) if (!process.env[key]) throw new Error(`${key} is missing in backend/.env`);
}

function createApp() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  app.use("/api", require("./routes"));
  app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));
  app.use(express.static(DIST));
  app.use((err, req, res, next) => {
    const status = err.status || (err.code === 11000 ? 409 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ message: status === 500 ? "Something went wrong" : err.code === 11000 ? "Already exists" : err.message });
  });
  return app;
}

async function start() {
  loadEnv();
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 6000 }).catch((err) => {
    throw new Error("Could not connect to MongoDB: " + err.message);
  });
  const port = Number(process.env.PORT) || 4000;
  const host = process.env.HOST || "127.0.0.1";
  const server = createApp().listen(port, host, () => {
    const url = `http://localhost:${port}`;
    console.log(`\nGitHub clone is running at ${url}\nKeep this window open. Press Ctrl+C to stop.\n`);
    if (process.platform === "win32" && process.env.OPEN_BROWSER) require("child_process").exec(`start "" ${url}`);
  });
  server.on("error", (err) => {
    console.error(err.code === "EADDRINUSE" ? `Port ${port} is already in use. Change PORT in backend/.env.` : err.message);
    process.exit(1);
  });
}

module.exports = { start, createApp };

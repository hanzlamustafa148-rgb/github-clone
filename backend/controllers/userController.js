const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const { listCommits } = require("../lib/history");
const { HttpError, text } = require("../lib/http");

const session = (user) => ({
  token: jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: "7d" }),
  user: { _id: user._id, username: user.username, email: user.email, bio: user.bio },
});

async function signup(req, res) {
  const username = text(req.body.username).toLowerCase();
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) throw new HttpError(400, "Username needs 3-30 letters, numbers, - or _");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address");
  if (password.length < 8) throw new HttpError(400, "Password needs at least 8 characters");
  if (await User.exists({ $or: [{ email }, { username }] })) throw new HttpError(409, "That username or email is already taken");
  const user = await User.create({ username, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
}

async function login(req, res) {
  const user = await User.findOne({ email: text(req.body.email).toLowerCase() }).select("+password");
  const ok = user && (await bcrypt.compare(String(req.body.password || ""), user.password));
  if (!ok) throw new HttpError(401, "Wrong email or password");
  res.json(session(user));
}

async function profile(req, res) {
  const user = await User.findOne({ username: text(req.params.username).toLowerCase() });
  if (!user) throw new HttpError(404, "User not found");
  const isMe = String(user._id) === req.userId;

  const repos = await Repository.find({ owner: user._id, ...(isMe ? {} : { isPublic: true }) }).sort("-updatedAt").lean();
  const since = new Date(Date.now() - 182 * 864e5);
  const visible = isMe ? {} : { repository: { $in: await Repository.distinct("_id", { isPublic: true }) } };
  const issues = await Issue.find({ author: user._id, createdAt: { $gte: since }, ...visible }).lean();
  const commits = (await Promise.all(repos.map((r) => listCommits(`${user.username}/${r.name}`)))).flat();

  // Real activity: repositories created, issues opened and commits pushed.
  const activity = {};
  for (const date of [...repos.map((r) => r.createdAt), ...issues.map((i) => i.createdAt), ...commits.map((c) => new Date(c.date))]) {
    if (date < since) continue;
    const day = date.toISOString().slice(0, 10);
    activity[day] = (activity[day] || 0) + 1;
  }
  res.json({
    user: { username: user.username, bio: user.bio, joined: user.createdAt, email: isMe ? user.email : undefined },
    isMe,
    repos,
    commits: commits.length,
    activity,
  });
}

async function updateMe(req, res) {
  const bio = text(req.body.bio).slice(0, 160);
  const { matchedCount } = await User.updateOne({ _id: req.userId }, { bio });
  if (!matchedCount) throw new HttpError(401, "Please log in again");
  res.json({ bio });
}

module.exports = { signup, login, profile, updateMe };

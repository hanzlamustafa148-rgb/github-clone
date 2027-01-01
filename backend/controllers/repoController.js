const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
const storage = require("../lib/storage");
const { listCommits, readFile } = require("../lib/history");
const { HttpError, text, loadRepo } = require("../lib/http");

const LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "C++", "Go", "HTML", "CSS"];
const pathOf = (repo) => `${repo.owner.username}/${repo.name}`;

async function withStars(repos, userId) {
  const ids = repos.map((r) => r._id);
  const counts = await User.aggregate([
    { $unwind: "$starRepos" },
    { $match: { starRepos: { $in: ids } } },
    { $group: { _id: "$starRepos", count: { $sum: 1 } } },
  ]);
  const mine = new Set(((await User.findById(userId))?.starRepos || []).map(String));
  const stars = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  return repos.map((r) => ({ ...r.toObject(), stars: stars[r._id] || 0, starred: mine.has(String(r._id)) }));
}

async function list(req, res) {
  const mine = await Repository.find({ owner: req.userId }).sort("-updatedAt").populate("owner", "username");
  const explore = await Repository.find({ owner: { $ne: req.userId }, isPublic: true }).sort("-updatedAt").limit(6).populate("owner", "username");
  res.json({ mine: await withStars(mine, req.userId), explore: await withStars(explore, req.userId) });
}

async function create(req, res) {
  const name = text(req.body.name).toLowerCase().replace(/\s+/g, "-");
  if (!/^[a-z0-9_][a-z0-9._-]{0,59}$/.test(name) || name.includes("..")) throw new HttpError(400, "Use letters, numbers, dots, - or _ in the name");
  if (await Repository.exists({ owner: req.userId, name })) throw new HttpError(409, "You already have a repository with this name");
  const repo = await Repository.create({
    name,
    description: text(req.body.description).slice(0, 200),
    language: LANGUAGES.includes(req.body.language) ? req.body.language : "JavaScript",
    isPublic: req.body.isPublic !== false,
    owner: req.userId,
  });
  res.status(201).json({ _id: repo._id });
}

async function details(req, res) {
  const repo = await loadRepo(req);
  const [full] = await withStars([repo], req.userId);
  const issues = await Issue.find({ repository: repo._id }).sort("-createdAt").populate("author", "username");
  res.json({
    repo: full,
    isOwner: String(repo.owner._id) === req.userId,
    issues,
    commits: await listCommits(pathOf(repo)),
  });
}

async function file(req, res) {
  const repo = await loadRepo(req);
  const body = await readFile(pathOf(repo), text(req.query.commit), text(req.query.path)).catch(() => {
    throw new HttpError(404, "File not found");
  });
  const binary = body.includes(0);
  res.json({ binary, content: binary ? "" : body.toString("utf8").slice(0, 200000) });
}

async function setVisibility(req, res) {
  const repo = await loadRepo(req, { ownerOnly: true });
  repo.isPublic = !repo.isPublic;
  await repo.save();
  res.json({ isPublic: repo.isPublic });
}

async function toggleStar(req, res) {
  const repo = await loadRepo(req);
  const starred = await User.exists({ _id: req.userId, starRepos: repo._id });
  await User.updateOne({ _id: req.userId }, starred ? { $pull: { starRepos: repo._id } } : { $addToSet: { starRepos: repo._id } });
  res.json({ starred: !starred });
}

async function remove(req, res) {
  const repo = await loadRepo(req, { ownerOnly: true });
  await Issue.deleteMany({ repository: repo._id });
  await User.updateMany({}, { $pull: { starRepos: repo._id } });
  await storage.remove(pathOf(repo));
  await repo.deleteOne();
  res.json({ ok: true });
}

module.exports = { list, create, details, file, setVisibility, toggleStar, remove };

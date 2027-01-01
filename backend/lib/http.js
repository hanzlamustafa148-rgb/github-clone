const jwt = require("jsonwebtoken");
const { isValidObjectId } = require("mongoose");
const Repository = require("../models/repoModel");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const text = (value) => (typeof value === "string" ? value.trim() : "");

function requireLogin(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    req.userId = jwt.verify(token, process.env.JWT_SECRET_KEY).id;
    next();
  } catch {
    next(new HttpError(401, "Please log in again"));
  }
}

// Loads :id, hiding other people's private repositories.
async function loadRepo(req, { ownerOnly = false } = {}) {
  const repo = isValidObjectId(req.params.id) && (await Repository.findById(req.params.id).populate("owner", "username"));
  const isOwner = repo && String(repo.owner?._id) === req.userId;
  if (!repo || (!repo.isPublic && !isOwner)) throw new HttpError(404, "Repository not found");
  if (ownerOnly && !isOwner) throw new HttpError(403, "Only the owner can do this");
  return repo;
}

module.exports = { HttpError, handle, text, requireLogin, loadRepo };

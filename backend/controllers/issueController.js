const { isValidObjectId } = require("mongoose");
const Issue = require("../models/issueModel");
const { HttpError, text, loadRepo } = require("../lib/http");

async function create(req, res) {
  const repo = await loadRepo(req);
  const title = text(req.body.title).slice(0, 120);
  if (!title) throw new HttpError(400, "Give the issue a title");
  const issue = await Issue.create({
    title,
    description: text(req.body.description).slice(0, 2000),
    repository: repo._id,
    author: req.userId,
  });
  res.status(201).json(issue);
}

// The repository owner or the person who opened the issue can close or reopen it.
async function toggle(req, res) {
  const repo = await loadRepo(req);
  const issue = isValidObjectId(req.params.issueId) && (await Issue.findOne({ _id: req.params.issueId, repository: repo._id }));
  if (!issue) throw new HttpError(404, "Issue not found");
  if (![String(repo.owner._id), String(issue.author)].includes(req.userId)) throw new HttpError(403, "You can't change this issue");
  issue.status = issue.status === "open" ? "closed" : "open";
  await issue.save();
  res.json(issue);
}

module.exports = { create, toggle };

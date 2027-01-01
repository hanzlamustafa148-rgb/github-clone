// Reads the commits that the CLI pushed for a repository.
const storage = require("./storage");

const ID = /^[0-9a-f-]{36}$/;

async function listCommits(repoPath) {
  const keys = await storage.list(`${repoPath}/commits`);
  const metas = keys.filter((k) => /\/commits\/[0-9a-f-]{36}\/commit\.json$/.test(k));
  const commits = await Promise.all(metas.map(async (k) => JSON.parse(await storage.get(k))));
  return commits.sort((a, b) => b.date.localeCompare(a.date));
}

async function readFile(repoPath, commitID, file) {
  if (!ID.test(commitID)) throw new Error("Invalid commit ID");
  const meta = JSON.parse(await storage.get(`${repoPath}/commits/${commitID}/commit.json`));
  if (!meta.files.includes(file)) throw new Error("File not found in this commit");
  return storage.get(`${repoPath}/commits/${commitID}/files/${file}`);
}

module.exports = { listCommits, readFile };

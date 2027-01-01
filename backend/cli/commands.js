// A small version control system. Everything is kept in a .vault folder:
//   .vault/config.json            the username/repository it is linked to
//   .vault/staging/               files waiting to be committed
//   .vault/commits/<id>/files/    the files of each commit
//   .vault/commits/<id>/commit.json
const fs = require("fs").promises;
const path = require("path");
const { randomUUID } = require("crypto");

const ROOT = process.cwd();
const VAULT = path.join(ROOT, ".vault");
const STAGING = path.join(VAULT, "staging");
const COMMITS = path.join(VAULT, "commits");
const SKIP = new Set([".vault", ".git", "node_modules"]);

const toKey = (p) => p.split(path.sep).join("/");
const exists = (p) => fs.access(p).then(() => true, () => false);

async function config() {
  if (!(await exists(path.join(VAULT, "config.json")))) throw new Error("Not a vault repository. Run init first.");
  return JSON.parse(await fs.readFile(path.join(VAULT, "config.json"), "utf8"));
}

async function walk(dir, base = dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full, base)));
    else if (entry.isFile()) files.push(path.relative(base, full));
  }
  return files;
}

async function copy(from, to) {
  await fs.mkdir(path.dirname(to), { recursive: true });
  await fs.copyFile(from, to);
}

async function commitsList() {
  const ids = await fs.readdir(COMMITS).catch(() => []);
  const all = await Promise.all(ids.map(async (id) => JSON.parse(await fs.readFile(path.join(COMMITS, id, "commit.json"), "utf8"))));
  return all.sort((a, b) => b.date.localeCompare(a.date));
}

async function init(repo) {
  if (!/^[\w-]{3,30}\/[\w.-]{1,60}$/.test(repo) || repo.includes("..")) throw new Error("Use the form username/repository");
  if (await exists(path.join(VAULT, "config.json"))) throw new Error("This folder is already a vault repository.");
  await fs.mkdir(STAGING, { recursive: true });
  await fs.mkdir(COMMITS, { recursive: true });
  await fs.writeFile(path.join(VAULT, "config.json"), JSON.stringify({ repo: repo.toLowerCase() }, null, 2));
  console.log(`Repository initialised and linked to ${repo}`);
}

async function add(targets) {
  await config();
  let count = 0;
  for (const target of targets) {
    const full = path.resolve(ROOT, target);
    const relative = path.relative(ROOT, full);
    if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error(`${target} is outside this repository`);
    if (relative.split(path.sep).some((part) => SKIP.has(part))) throw new Error(`${target} can't be added`);
    const info = await fs.stat(full).catch(() => null);
    if (!info) throw new Error(`${target} does not exist`);
    const files = info.isDirectory() ? (await walk(full)).map((f) => path.join(relative, f)) : [relative];
    for (const file of files) {
      await copy(path.join(ROOT, file), path.join(STAGING, file));
      console.log("  staged " + toKey(file));
      count++;
    }
  }
  console.log(`${count} file(s) staged`);
}

async function status() {
  const { repo } = await config();
  const files = await walk(STAGING);
  console.log(`Linked to ${repo}`);
  console.log(files.length ? "Staged files:\n" + files.map((f) => "  " + toKey(f)).join("\n") : "Nothing staged");
}

async function commit(message) {
  await config();
  const staged = await walk(STAGING);
  if (!staged.length) throw new Error("Nothing to commit. Use add first.");
  const [parent] = await commitsList();
  const id = randomUUID();
  const target = path.join(COMMITS, id, "files");

  // Each commit is a full snapshot: the previous one plus the staged files.
  if (parent) for (const f of parent.files) await copy(path.join(COMMITS, parent.id, "files", f), path.join(target, f));
  for (const f of staged) await copy(path.join(STAGING, f), path.join(target, f));

  const files = (await walk(target)).map(toKey).sort();
  const meta = { id, parent: parent?.id || null, message, date: new Date().toISOString(), changed: staged.map(toKey).sort(), files };
  await fs.writeFile(path.join(COMMITS, id, "commit.json"), JSON.stringify(meta, null, 2));
  await fs.rm(STAGING, { recursive: true, force: true });
  await fs.mkdir(STAGING, { recursive: true });
  console.log(`[${id}] ${message} (${staged.length} file(s) changed)`);
}

async function log() {
  await config();
  const commits = await commitsList();
  if (!commits.length) return console.log("No commits yet");
  for (const c of commits) console.log(`${c.id}  ${new Date(c.date).toLocaleString()}  ${c.message}`);
}

async function push() {
  const { repo } = await config();
  const storage = require("../lib/storage");
  const remote = new Set(await storage.list(`${repo}/commits`));
  let count = 0;
  for (const c of (await commitsList()).reverse()) {
    const base = `${repo}/commits/${c.id}`;
    if (remote.has(`${base}/commit.json`)) continue;
    for (const f of c.files) await storage.put(`${base}/files/${f}`, await fs.readFile(path.join(COMMITS, c.id, "files", f)));
    // Written last, so a half-finished push is never listed.
    await storage.put(`${base}/commit.json`, await fs.readFile(path.join(COMMITS, c.id, "commit.json")));
    count++;
  }
  console.log(count ? `Pushed ${count} commit(s) to ${repo} (${storage.name})` : "Everything up to date");
}

async function pull() {
  const { repo } = await config();
  const storage = require("../lib/storage");
  const { listCommits } = require("../lib/history");
  let count = 0;
  for (const c of await listCommits(repo)) {
    const dir = path.join(COMMITS, c.id);
    if (await exists(path.join(dir, "commit.json"))) continue;
    for (const f of c.files) {
      const to = path.resolve(dir, "files", f);
      if (!to.startsWith(path.resolve(dir, "files") + path.sep)) throw new Error("The remote commit has an invalid file path");
      await fs.mkdir(path.dirname(to), { recursive: true });
      await fs.writeFile(to, await storage.get(`${repo}/commits/${c.id}/files/${f}`));
    }
    await fs.writeFile(path.join(dir, "commit.json"), JSON.stringify(c, null, 2));
    count++;
  }
  console.log(count ? `Pulled ${count} commit(s). Use revert <commitID> to restore files.` : "Already up to date");
}

async function revert(commitID) {
  await config();
  const matches = (await commitsList()).filter((c) => c.id.startsWith(commitID));
  if (matches.length !== 1) throw new Error(matches.length ? "That ID matches more than one commit" : "Commit not found");
  for (const f of matches[0].files) await copy(path.join(COMMITS, matches[0].id, "files", f), path.join(ROOT, f));
  console.log(`Restored ${matches[0].files.length} file(s) from "${matches[0].message}"`);
}

module.exports = { init, add, status, commit, log, push, pull, revert };

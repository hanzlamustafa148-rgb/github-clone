const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const CLI = path.join(__dirname, "..", "index.js");

test("commit, push, pull and revert", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "vault-"));
  const env = { ...process.env, REMOTE_DIR: path.join(base, "remote"), S3_BUCKET: "" };
  const dir = (name) => (fs.mkdirSync(path.join(base, name), { recursive: true }), path.join(base, name));
  const a = dir("a");
  const b = dir("b");
  const vault = (cwd, ...args) => execFileSync(process.execPath, [CLI, ...args], { cwd, env, encoding: "utf8" });

  vault(a, "init", "tester/demo");
  fs.mkdirSync(path.join(a, "src"));
  fs.writeFileSync(path.join(a, "src", "app.js"), "one");
  fs.writeFileSync(path.join(a, "readme.txt"), "hello");
  vault(a, "add", ".");
  const first = vault(a, "commit", "First").match(/\[(.+?)\]/)[1];
  assert.match(vault(a, "status"), /Nothing staged/);

  fs.writeFileSync(path.join(a, "src", "app.js"), "two");
  vault(a, "add", "src/app.js");
  const second = vault(a, "commit", "Second").match(/\[(.+?)\]/)[1];
  assert.match(vault(a, "push"), /Pushed 2/);
  assert.match(vault(a, "push"), /up to date/);

  vault(b, "init", "tester/demo");
  assert.match(vault(b, "pull"), /Pulled 2/);
  vault(b, "revert", second);
  assert.equal(fs.readFileSync(path.join(b, "src", "app.js"), "utf8"), "two");
  assert.equal(fs.readFileSync(path.join(b, "readme.txt"), "utf8"), "hello");
  vault(b, "revert", first);
  assert.equal(fs.readFileSync(path.join(b, "src", "app.js"), "utf8"), "one");

  const outside = spawnSync(process.execPath, [CLI, "add", "../remote"], { cwd: a, env, encoding: "utf8" });
  assert.equal(outside.status, 1);
  const empty = spawnSync(process.execPath, [CLI, "commit", "Nothing"], { cwd: a, env, encoding: "utf8" });
  assert.match(empty.stderr, /Nothing to commit/);
  fs.rmSync(base, { recursive: true, force: true });
});

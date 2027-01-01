#!/usr/bin/env node
// Node.js 25+ removed SlowBuffer, which a jsonwebtoken dependency still reads at load time.
const buffer = require("buffer");
if (!buffer.SlowBuffer) buffer.SlowBuffer = buffer.Buffer;

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");
const cli = require("./cli/commands");

const run = (fn) => async (argv) => {
  try {
    await fn(argv);
  } catch (err) {
    console.error("Error: " + err.message);
    process.exitCode = 1;
  }
};

yargs(hideBin(process.argv))
  .scriptName("vault")
  .command("start", "Start the website and API", {}, run(() => require("./server").start()))
  .command("init <repo>", "Set up version control here, linked to username/repository", {}, run((a) => cli.init(a.repo)))
  .command("add <files..>", "Stage files or folders", {}, run((a) => cli.add(a.files)))
  .command("status", "Show staged files", {}, run(() => cli.status()))
  .command("commit <message>", "Save the staged files as a commit", {}, run((a) => cli.commit(a.message)))
  .command("log", "List commits", {}, run(() => cli.log()))
  .command("push", "Upload commits to the remote", {}, run(() => cli.push()))
  .command("pull", "Download commits from the remote", {}, run(() => cli.pull()))
  .command("revert <commitID>", "Restore the files of a commit", {}, run((a) => cli.revert(a.commitID)))
  .demandCommand(1, "You need at least one command")
  .strict()
  .help()
  .parse();

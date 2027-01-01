// Where pushed commits live: a local folder by default, or an S3 bucket when S3_BUCKET is set.
const fs = require("fs").promises;
const path = require("path");

const ROOT = process.env.REMOTE_DIR || path.join(__dirname, "..", "data", "remote");

const inside = (key) => {
  const full = path.resolve(ROOT, key);
  if (!full.startsWith(path.resolve(ROOT) + path.sep)) throw new Error("Invalid path");
  return full;
};

const local = {
  name: "local folder",
  async put(key, body) {
    const file = inside(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body);
  },
  get: (key) => fs.readFile(inside(key)),
  async list(prefix) {
    const base = inside(prefix);
    const entries = await fs.readdir(base, { recursive: true, withFileTypes: true }).catch(() => []);
    return entries
      .filter((e) => e.isFile())
      .map((e) => path.relative(ROOT, path.join(e.parentPath || e.path, e.name)).split(path.sep).join("/"));
  },
  remove: (prefix) => fs.rm(inside(prefix), { recursive: true, force: true }),
};

function s3Storage(Bucket) {
  const AWS = require("aws-sdk");
  const s3 = new AWS.S3({ region: process.env.AWS_REGION || "ap-south-1" });
  const list = async (prefix) => {
    const keys = [];
    let ContinuationToken;
    do {
      const page = await s3.listObjectsV2({ Bucket, Prefix: prefix + "/", ContinuationToken }).promise();
      keys.push(...page.Contents.map((o) => o.Key));
      ContinuationToken = page.NextContinuationToken;
    } while (ContinuationToken);
    return keys;
  };
  return {
    name: "S3 bucket " + Bucket,
    put: (Key, Body) => s3.upload({ Bucket, Key, Body }).promise(),
    get: async (Key) => (await s3.getObject({ Bucket, Key }).promise()).Body,
    list,
    remove: async (prefix) => {
      for (const Key of await list(prefix)) await s3.deleteObject({ Bucket, Key }).promise();
    },
  };
}

module.exports = process.env.S3_BUCKET ? s3Storage(process.env.S3_BUCKET) : local;

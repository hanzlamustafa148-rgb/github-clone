const express = require("express");
const users = require("../controllers/userController");
const repos = require("../controllers/repoController");
const issues = require("../controllers/issueController");
const { handle, requireLogin } = require("../lib/http");

const router = express.Router();

router.post("/signup", handle(users.signup));
router.post("/login", handle(users.login));

router.use(requireLogin);
router.get("/users/:username", handle(users.profile));
router.put("/me", handle(users.updateMe));

router.get("/repos", handle(repos.list));
router.post("/repos", handle(repos.create));
router.get("/repos/:id", handle(repos.details));
router.get("/repos/:id/file", handle(repos.file));
router.patch("/repos/:id/visibility", handle(repos.setVisibility));
router.post("/repos/:id/star", handle(repos.toggleStar));
router.delete("/repos/:id", handle(repos.remove));

router.post("/repos/:id/issues", handle(issues.create));
router.patch("/repos/:id/issues/:issueId", handle(issues.toggle));

module.exports = router;

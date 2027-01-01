# GitHub Clone (MERN)

A GitHub-style web app with its own small version control tool, built with MongoDB, Express, React and Node.js. Commit files from the command line, push them, and browse them on the website.

> Learning project, not affiliated with GitHub. The app is called CodeVault.

![Repository page](./screenshots/repository.png)
![Dashboard](./screenshots/dashboard.png)

## Features

**Website**

- Sign up and log in with bcrypt password hashing and JWT
- Create public or private repositories, search them and star them
- Browse pushed files and commits
- Open, close and reopen issues
- Profile page with an activity graph built from real activity

**Command line tool**

- `init`, `add`, `status`, `commit`, `log`, `push`, `pull` and `revert`
- Every commit is a full snapshot with its own ID, message and date
- Pushes to a local folder by default, or to an AWS S3 bucket

![Profile](./screenshots/profile.png)

## Tech stack

| Part | Built with |
| --- | --- |
| `frontend/` | React, React Router, Vite |
| `backend/` (API) | Node.js, Express, Mongoose, JWT, bcryptjs |
| `backend/cli/` (version control) | Node.js, yargs |
| Database | MongoDB |

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer and [MongoDB Community Server](https://www.mongodb.com/try/download/community), with MongoDB running.

**Windows:** download or clone this repository and double-click `start.bat`.

**Any system:**

```bash
cd frontend && npm ci && npm run build
cd ../backend && npm ci && npm start
```

Then open http://localhost:4000 and create an account.

## Use the command line tool

Run `npm link` once inside `backend/` to get the `vault` command. Create a repository on the website, then run this in your project folder:

```bash
vault init your-username/your-repository
vault add .
vault commit "First commit"
vault push
```

Refresh the repository page to see your files. To go back to an older version:

```bash
vault log
vault revert <commit-id>
```

`node_modules`, `.git` and `.vault` are skipped. Other files, such as `.env`, are not, so add files by name if a folder holds secrets.

## Settings

`backend/.env` is created on the first run with a random secret.

| Setting | Purpose |
| --- | --- |
| `PORT` | Website and API port, 4000 by default |
| `MONGODB_URI` | MongoDB address |
| `JWT_SECRET_KEY` | Signs login tokens |
| `S3_BUCKET`, `AWS_REGION` | Optional. Push to S3 instead of a local folder, using your AWS credentials |

## API

All routes start with `/api`. Everything except sign up and log in needs an `Authorization: Bearer <token>` header.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/signup`, `/login` | Create an account, log in |
| GET | `/users/:username` | Profile and activity |
| PUT | `/me` | Update your bio |
| GET, POST | `/repos` | List or create repositories |
| GET, DELETE | `/repos/:id` | View or delete a repository |
| GET | `/repos/:id/file` | Read a file from a commit |
| PATCH | `/repos/:id/visibility` | Switch between public and private |
| POST | `/repos/:id/star` | Star or unstar |
| POST | `/repos/:id/issues` | Open an issue |
| PATCH | `/repos/:id/issues/:issueId` | Close or reopen an issue |

## Tests

```bash
cd backend && npm test
```

## Not built yet

- Branches, merging and diffs
- Login for the command line tool: anyone who can write to the storage folder or bucket can push
- The S3 option has not been tested against a real bucket

## Credits

Based on [CODEVAULT by Alok Kumar](https://github.com/Alokkumar-design/CODEVAULT), released under the MIT License, which builds on the [GitHub project](https://github.com/apna-college/Github) from Apna College's Delta course.

Changes in this version:

- Replaced the demo data with real accounts, stars, issues and activity
- Wrong passwords are rejected, and private repositories stay private
- Rewrote the command line tool: folders keep their structure, and each commit holds a full snapshot
- Pushed commits and files can be viewed on the website
- Works without an AWS account

## License

[MIT](./LICENSE)

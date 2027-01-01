import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getSession } from "../api";
import "./dashboard.css";

export const COLORS = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219",
  "C++": "#f34b7d", Go: "#00ADD8", HTML: "#e34c26", CSS: "#663399",
};

export const ago = (date) => {
  const mins = Math.round((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.round(mins / 60)} h ago`;
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

export const Star = ({ repo, onClick }) => (
  <button className={`btn-star ${repo.starred ? "starred" : ""}`} aria-pressed={repo.starred} onClick={onClick}>
    {repo.starred ? "★ Starred" : "☆ Star"} {repo.stars}
  </button>
);

const COMMANDS = [
  ["init <user>/<repo>", "Link this folder to a repository"],
  ["add .", "Stage your files"],
  ['commit "message"', "Save a snapshot"],
  ["push", "Send commits to the website"],
  ["log", "List commits"],
  ["revert <id>", "Go back to a commit"],
];

function NewRepo({ onDone, onCancel }) {
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    try {
      await api("/repos", { method: "POST", body: { ...form, isPublic: form.visibility === "public" } });
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <form className="create-repo-form" onSubmit={submit}>
      <h3>Create a new repository</h3>
      <div className="form-group">
        <label htmlFor="name">Repository name</label>
        <input id="name" name="name" className="form-input" maxLength={60} required autoFocus />
      </div>
      <div className="form-group">
        <label htmlFor="description">Description (optional)</label>
        <input id="description" name="description" className="form-input" maxLength={200} />
      </div>
      <div className="row">
        <div className="form-group" style={{ flex: 1 }}>
          <label htmlFor="language">Main language</label>
          <select id="language" name="language" className="form-input">{Object.keys(COLORS).map((l) => <option key={l}>{l}</option>)}</select>
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label htmlFor="visibility">Who can see it</label>
          <select id="visibility" name="visibility" className="form-input">
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
        <button className="btn-new-repo">Create repository</button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  const { user } = getSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => api("/repos").then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const star = async (repo) => {
    await api(`/repos/${repo._id}/star`, { method: "POST" }).catch((e) => setError(e.message));
    load();
  };

  const mine = data?.mine || [];
  const shown = mine.filter((r) => `${r.name} ${r.description}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section id="dashboard">
      <aside>
        <div className="user-card">
          <div className="avatar" style={{ margin: "0 auto 12px" }}>{user.username[0].toUpperCase()}</div>
          <h3 className="user-card-name"><Link to={`/u/${user.username}`}>{user.username}</Link></h3>
          <div className="user-card-stats" style={{ marginTop: 16 }}>
            <div className="stat-item"><div className="num">{mine.length}</div><div className="label">Repositories</div></div>
            <div className="stat-item"><div className="num">{mine.reduce((n, r) => n + r.stars, 0)}</div><div className="label">Stars</div></div>
          </div>
        </div>
        <div className="dashboard-sidebar">
          <h3>Explore</h3>
          {data && !data.explore.length && <p className="muted">Public repositories from other people will show up here.</p>}
          {data?.explore.map((r) => (
            <div className="sidebar-repo-item" key={r._id}>
              <Link className="name" to={`/repo/${r._id}`}>{r.owner?.username}/{r.name}</Link>
              <div className="desc">{r.description || "No description"}</div>
            </div>
          ))}
        </div>
      </aside>

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div className="dashboard-header-title">
            <h2>Repositories</h2>
            <span className="count-pill">{mine.length}</span>
          </div>
          <button className="btn-new-repo" onClick={() => setCreating(!creating)}>New</button>
        </div>
        {creating && <NewRepo onCancel={() => setCreating(false)} onDone={() => { setCreating(false); load(); }} />}
        {error && <p className="error" role="alert">{error}</p>}
        {mine.length > 0 && (
          <div className="search-filter-row">
            <input className="search-input" style={{ paddingLeft: 14 }} aria-label="Find a repository" placeholder="Find a repository..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}
        {shown.map((r) => (
          <div className="repo-card" key={r._id}>
            <div className="repo-info">
              <div className="repo-header-line">
                <Link className="repo-name-link" to={`/repo/${r._id}`}>{r.name}</Link>
                <span className="visibility-tag">{r.isPublic ? "Public" : "Private"}</span>
              </div>
              <p className="repo-desc">{r.description || "No description"}</p>
              <div className="repo-metadata">
                <span className="lang-tag"><span className="lang-dot" style={{ background: COLORS[r.language] }} />{r.language}</span>
                <span>Updated {ago(r.updatedAt)}</span>
              </div>
            </div>
            <Star repo={r} onClick={() => star(r)} />
          </div>
        ))}
        {!data && !error && <p className="empty">Loading...</p>}
        {data && !mine.length && !creating && <p className="empty">No repositories yet. Click New to create your first one.</p>}
        {mine.length > 0 && !shown.length && <p className="empty">Nothing matches "{query}".</p>}
      </main>

      <aside className="cli-card">
        <h3>Command line</h3>
        <p className="muted" style={{ margin: "0 0 14px" }}>Run these in your project folder:</p>
        {COMMANDS.map(([cmd, desc]) => (
          <div className="cli-command-item" key={cmd}>
            <div><code>vault {cmd}</code><div className="muted" style={{ fontSize: 12, fontFamily: "system-ui" }}>{desc}</div></div>
          </div>
        ))}
      </aside>
    </section>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, getSession } from "../api";
import { ago, COLORS, Star } from "./Dashboard";
import "./dashboard.css";

function Code({ repo, commits }) {
  const [commitId, setCommitId] = useState(commits[0]?.id);
  const [open, setOpen] = useState(null);
  const commit = commits.find((c) => c.id === commitId);

  if (!commits.length) {
    return (
      <div className="panel">
        <h3>Nothing pushed yet</h3>
        <p className="muted">Open your project folder in a terminal and run:</p>
        <pre className="code">{`vault init ${repo.owner.username}/${repo.name}\nvault add .\nvault commit "First commit"\nvault push`}</pre>
      </div>
    );
  }

  const show = async (file) => {
    if (open?.file === file) return setOpen(null);
    const data = await api(`/repos/${repo._id}/file?commit=${commit.id}&path=${encodeURIComponent(file)}`).catch((e) => ({ content: e.message }));
    setOpen({ file, ...data });
  };

  return (
    <div className="panel">
      <div className="row spread" style={{ marginBottom: 12 }}>
        <div><strong>{commit.message}</strong> <span className="muted">{ago(commit.date)}</span></div>
        <select className="form-input mono" style={{ width: "auto" }} aria-label="Commit" value={commitId} onChange={(e) => { setCommitId(e.target.value); setOpen(null); }}>
          {commits.map((c) => <option key={c.id} value={c.id}>{c.id.slice(0, 7)} {c.message.slice(0, 40)}</option>)}
        </select>
      </div>
      {commit.files.map((f) => (
        <div key={f}>
          <button className="file mono" aria-expanded={open?.file === f} onClick={() => show(f)}>{f}</button>
          {open?.file === f && <pre className="code">{open.binary ? "This file can't be shown as text." : open.content}</pre>}
        </div>
      ))}
    </div>
  );
}

const Commits = ({ commits }) => (
  <div className="panel">
    {!commits.length && <p className="empty">No commits pushed yet.</p>}
    {commits.map((c) => (
      <div className="item" key={c.id}>
        <div><strong>{c.message}</strong><div className="muted">{ago(c.date)}, {c.changed.length} file{c.changed.length === 1 ? "" : "s"} changed</div></div>
        <span className="mono muted">{c.id.slice(0, 7)}</span>
      </div>
    ))}
  </div>
);

function Issues({ repo, issues, isOwner, reload }) {
  const [error, setError] = useState("");
  const me = getSession().user.username;

  const run = async (path, options) => {
    try {
      await api(path, options);
      setError("");
      await reload();
      return true;
    } catch (e) {
      setError(e.message);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target;
    if (await run(`/repos/${repo._id}/issues`, { method: "POST", body: Object.fromEntries(new FormData(form)) })) form.reset();
  };

  return (
    <>
      <form className="panel" onSubmit={submit}>
        <h3>Open an issue</h3>
        <div className="form-group"><input name="title" className="form-input" aria-label="Title" placeholder="Title" maxLength={120} required /></div>
        <div className="form-group"><textarea name="description" className="form-input" aria-label="Details" placeholder="Details (optional)" rows={3} maxLength={2000} style={{ fontFamily: "inherit", resize: "vertical" }} /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn-new-repo">Submit issue</button>
      </form>
      <div className="panel">
        {!issues.length && <p className="empty">No issues yet.</p>}
        {issues.map((i) => (
          <div className="item" key={i._id}>
            <div>
              <div className="row"><span className={`state ${i.status}`}>{i.status === "open" ? "Open" : "Closed"}</span><strong>{i.title}</strong></div>
              {i.description && <p className="muted" style={{ margin: "6px 0", whiteSpace: "pre-wrap" }}>{i.description}</p>}
              <div className="muted">Opened by {i.author?.username || "a deleted user"}, {ago(i.createdAt)}</div>
            </div>
            {(isOwner || i.author?.username === me) && (
              <button className="btn-cancel" onClick={() => run(`/repos/${repo._id}/issues/${i._id}`, { method: "PATCH" })}>{i.status === "open" ? "Close" : "Reopen"}</button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default function Repo() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Code");

  const load = useCallback(() => api(`/repos/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { setData(null); setError(""); load(); }, [load]);

  if (!data) return <div className="page"><p className="empty">{error || "Loading..."}</p></div>;
  const { repo, issues, commits, isOwner } = data;
  const act = (path, method) => api(`/repos/${id}${path}`, { method }).then(load).catch((e) => setError(e.message));

  const remove = async () => {
    if (!window.confirm(`Delete ${repo.name} with its issues and pushed commits? This can't be undone.`)) return;
    try {
      await api(`/repos/${id}`, { method: "DELETE" });
      navigate("/");
    } catch (e) {
      setError(e.message);
    }
  };

  const openIssues = issues.filter((i) => i.status === "open").length;
  const tabs = { Code: "Code", Commits: `Commits (${commits.length})`, Issues: `Issues (${openIssues})` };

  return (
    <div className="page">
      <div className="row spread">
        <div className="row">
          <h1 className="repo-title"><Link to={`/u/${repo.owner.username}`}>{repo.owner.username}</Link> / {repo.name}</h1>
          <span className="visibility-tag">{repo.isPublic ? "Public" : "Private"}</span>
        </div>
        <div className="row">
          <Star repo={repo} onClick={() => act("/star", "POST")} />
          {isOwner && <button className="btn-cancel" onClick={() => act("/visibility", "PATCH")}>Make {repo.isPublic ? "private" : "public"}</button>}
          {isOwner && <button className="btn-logout" style={{ padding: "7px 14px", fontSize: 13 }} onClick={remove}>Delete</button>}
        </div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>{repo.description || "No description"}</p>
      <span className="lang-tag muted"><span className="lang-dot" style={{ background: COLORS[repo.language] }} />{repo.language}</span>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabs" role="tablist">
        {Object.entries(tabs).map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {tab === "Code" && <Code repo={repo} commits={commits} />}
      {tab === "Commits" && <Commits commits={commits} />}
      {tab === "Issues" && <Issues repo={repo} issues={issues} isOwner={isOwner} reload={load} />}
    </div>
  );
}

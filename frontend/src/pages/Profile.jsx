import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import HeatMap from "@uiw/react-heat-map";
import { api } from "../api";
import "./dashboard.css";

const START = new Date(Date.now() - 182 * 864e5);

export default function Profile() {
  const { username } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => api(`/users/${encodeURIComponent(username)}`).then(setData).catch((e) => setError(e.message)), [username]);
  useEffect(() => { setData(null); setError(""); load(); }, [load]);

  if (!data) return <div className="page"><p className="empty">{error || "Loading..."}</p></div>;
  const { user, isMe, repos, commits, activity } = data;
  const days = Object.entries(activity).map(([date, count]) => ({ date: date.replaceAll("-", "/"), count }));
  const total = days.reduce((n, d) => n + d.count, 0);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api("/me", { method: "PUT", body: { bio: e.target.bio.value } });
      setEditing(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <div className="panel row" style={{ gap: 20 }}>
        <div className="avatar">{user.username[0].toUpperCase()}</div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="repo-title">{user.username}</h1>
          {editing ? (
            <form className="row" onSubmit={save} style={{ marginTop: 8 }}>
              <input name="bio" className="form-input" style={{ flex: 1 }} aria-label="Bio" defaultValue={user.bio} maxLength={160} autoFocus />
              <button className="btn-new-repo">Save</button>
            </form>
          ) : (
            <p className="muted" style={{ margin: "4px 0" }}>{user.bio || (isMe ? "Add a short bio." : "No bio yet.")}</p>
          )}
          <span className="muted">Joined {new Date(user.joined).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
        </div>
        {isMe && !editing && <button className="btn-cancel" onClick={() => setEditing(true)}>Edit bio</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="panel">
        <div className="row spread"><h3>{total} contribution{total === 1 ? "" : "s"} in the last 6 months</h3><span className="muted">{commits} pushed commit{commits === 1 ? "" : "s"}</span></div>
        <div className="heat">
          <HeatMap
            value={days}
            startDate={START}
            endDate={new Date()}
            width={480}
            rectSize={13}
            space={3}
            legendCellSize={0}
            rectProps={{ rx: 2 }}
            weekLabels={["", "Mon", "", "Wed", "", "Fri", ""]}
            panelColors={{ 0: "#21262d", 2: "#0e4429", 4: "#006d32", 8: "#26a641", 16: "#39d353" }}
            style={{ color: "#8b949e" }}
            rectRender={(props, d) => <rect {...props}><title>{`${d.date}: ${d.count || 0}`}</title></rect>}
          />
        </div>
      </div>
      <div className="panel">
        <h3>Repositories</h3>
        {!repos.length && <p className="empty">No repositories yet.</p>}
        {repos.map((r) => (
          <div className="item" key={r._id}>
            <div><Link to={`/repo/${r._id}`}><b>{r.name}</b></Link><div className="muted">{r.description || "No description"}</div></div>
            <span className="visibility-tag">{r.isPublic ? "Public" : "Private"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

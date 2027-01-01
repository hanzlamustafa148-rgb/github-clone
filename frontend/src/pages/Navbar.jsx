import { Link, useNavigate } from "react-router-dom";
import { getSession, setSession } from "../api";
import "./navbar.css";

export default function Navbar() {
  const navigate = useNavigate();
  const { user } = getSession();

  const logout = () => {
    setSession(null);
    navigate("/login");
  };

  return (
    <nav>
      <Link to="/" className="nav-brand">
        <img src="/logo.svg" alt="" width="32" height="32" />
        <h3>CodeVault</h3>
      </Link>
      <div className="nav-links">
        <Link to="/" className="nav-item">Repositories</Link>
        <Link to={`/u/${user.username}`} className="user-profile-pill">
          <span className="avatar-circle">{user.username[0].toUpperCase()}</span>
          {user.username}
        </Link>
        <button className="btn-logout" onClick={logout}>Sign out</button>
      </div>
    </nav>
  );
}

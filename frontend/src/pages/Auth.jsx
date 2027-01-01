import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, setSession } from "../api";
import "./auth.css";

function AuthForm({ title, path, button, fields, footer }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      setSession(await api(path, { method: "POST", body: Object.fromEntries(new FormData(e.target)) }));
      navigate("/");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-logo-container">
        <img className="logo-login" src="/logo.svg" alt="CodeVault" />
      </div>
      <div className="login-box-wrapper">
        <h1 style={{ fontSize: 24, fontWeight: 500, margin: 0 }}>{title}</h1>
        <form className="login-box" onSubmit={submit} style={{ gap: 18 }}>
          {fields.map(({ label, name, ...input }) => (
            <div key={name}>
              <label className="label" htmlFor={name}>{label}</label>
              <input className="input" id={name} name={name} required {...input} />
            </div>
          ))}
          {error && <p className="error" role="alert" style={{ width: 250, margin: 0 }}>{error}</p>}
          <button className="submit-btn" disabled={busy}>{busy ? "Please wait..." : button}</button>
        </form>
        <div className="pass-box"><span>{footer}</span></div>
      </div>
    </div>
  );
}

const email = { label: "Email address", name: "email", type: "email", autoComplete: "email" };

export const Login = () => (
  <AuthForm
    title="Sign in to CodeVault"
    path="/login"
    button="Sign in"
    fields={[email, { label: "Password", name: "password", type: "password", autoComplete: "current-password" }]}
    footer={<>New here? <Link to="/signup">Create an account</Link></>}
  />
);

export const Signup = () => (
  <AuthForm
    title="Create your account"
    path="/signup"
    button="Create account"
    fields={[
      { label: "Username", name: "username", autoComplete: "username", minLength: 3, maxLength: 30 },
      email,
      { label: "Password", name: "password", type: "password", autoComplete: "new-password", minLength: 8 },
    ]}
    footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
  />
);

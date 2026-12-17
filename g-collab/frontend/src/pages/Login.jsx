import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try { await login(form); } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <h1>G-Collab</h1>
        <p className="muted">Connect. Collaborate. Create.</p>
        <form onSubmit={submit}>
          <label>Email<input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>Password<input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        </form>
        <p className="muted">New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}

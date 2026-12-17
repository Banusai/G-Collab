import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ name: "", email: "", password: "", department: "", year: 1, skills: "", interests: "", bio: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try { await register({ ...f, year: Number(f.year) }); } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="auth">
      <div className="auth-card wide">
        <h1>Create your profile</h1>
        <form onSubmit={submit}>
          <label>Full name<input required value={f.name} onChange={set("name")} /></label>
          <label>Email<input type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></label>
          <label>Password<input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} />
            <small>At least 8 characters</small></label>
          <div className="row">
            <label>Department<input required placeholder="CSE" value={f.department} onChange={set("department")} /></label>
            <label>Year
              <select value={f.year} onChange={set("year")}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y}>{y}</option>)}</select>
            </label>
          </div>
          <label>Skills<input placeholder="react, python, figma" value={f.skills} onChange={set("skills")} /><small>Separate with commas</small></label>
          <label>Interests<input placeholder="hackathons, healthcare ai" value={f.interests} onChange={set("interests")} /></label>
          <label>Short introduction<textarea maxLength={300} rows={3} value={f.bio} onChange={set("bio")} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        </form>
        <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, department: user.department, year: user.year, skills: user.skills.join(", "), interests: user.interests.join(", "), bio: user.bio });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    try {
      const d = await api("/students/me", { method: "PUT", body: { ...f, year: Number(f.year) } });
      setUser(d.user);
      setMsg({ type: "ok", text: "Profile saved" });
    } catch (err) { setMsg({ type: "error", text: err.message }); }
  }

  return (
    <>
      <h1>Your profile</h1>
      <p className="muted">{user.email}</p>
      <form className="panel" onSubmit={save}>
        <label>Name<input required value={f.name} onChange={set("name")} /></label>
        <div className="row">
          <label>Department<input required value={f.department} onChange={set("department")} /></label>
          <label>Year<select value={f.year} onChange={set("year")}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y}>{y}</option>)}</select></label>
        </div>
        <label>Skills<input value={f.skills} onChange={set("skills")} /><small>Separate with commas</small></label>
        <label>Interests<input value={f.interests} onChange={set("interests")} /></label>
        <label>Short introduction<textarea rows={3} maxLength={300} value={f.bio} onChange={set("bio")} /></label>
        {msg.text && <p className={msg.type} role="status">{msg.text}</p>}
        <button className="btn">Save changes</button>
      </form>
    </>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import Tags from "../components/Tags.jsx";

export default function Projects() {
  const [q, setQ] = useState("");
  const [projects, setProjects] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", skillsNeeded: "", openings: 1 });
  const [error, setError] = useState("");

  const load = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    return api(`/projects?${params}`).then((d) => setProjects(d.projects)).catch((e) => setError(e.message));
  };
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [q]);

  async function create(e) {
    e.preventDefault(); setError("");
    try {
      await api("/projects", { method: "POST", body: { ...form, openings: Number(form.openings) } });
      setForm({ title: "", description: "", skillsNeeded: "", openings: 1 });
      setShowForm(false);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="head">
        <h1>Projects</h1>
        <button className="btn" onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Post a project"}</button>
      </div>

      {showForm && (
        <form className="panel" onSubmit={create}>
          <label>Title<input required maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>What are you building?<textarea required rows={4} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="row">
            <label>Skills needed<input placeholder="python, react, ui/ux" value={form.skillsNeeded} onChange={(e) => setForm({ ...form, skillsNeeded: e.target.value })} /></label>
            <label>Open spots<input type="number" min={1} max={20} value={form.openings} onChange={(e) => setForm({ ...form, openings: e.target.value })} /></label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">Publish project</button>
        </form>
      )}

      <div className="filters">
        <input aria-label="Search projects" placeholder="Search by title or skill" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!showForm && error && <p className="error" role="alert">{error}</p>}

      {!projects ? <p className="muted">Loading…</p> : projects.length === 0 ? (
        <p className="empty">No open projects found. Post the first one.</p>
      ) : (
        <div className="grid">
          {projects.map((p) => (
            <article className="card" key={p._id}>
              <h3><Link to={`/projects/${p._id}`}>{p.title}</Link></h3>
              <p className="muted">{p.owner.name} · {p.owner.department} · {p.openings} spot{p.openings > 1 ? "s" : ""}</p>
              <p className="clamp">{p.description}</p>
              <Tags items={p.skillsNeeded} onClick={setQ} />
            </article>
          ))}
        </div>
      )}
    </>
  );
}

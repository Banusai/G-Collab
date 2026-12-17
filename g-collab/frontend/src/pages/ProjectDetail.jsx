import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import Tags from "../components/Tags.jsx";

export default function ProjectDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [state, setState] = useState(null);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api(`/projects/${id}`);
      setState(d);
      if (d.isOwner) setRequests((await api(`/projects/${id}/requests`)).requests);
    } catch (e) { setError(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = (fn) => async () => { setError(""); setNotice(""); try { await fn(); await load(); } catch (e) { setError(e.message); } };

  if (error && !state) return <p className="error" role="alert">{error}</p>;
  if (!state) return <p className="muted">Loading…</p>;
  const { project, isOwner, isMember, myRequest } = state;

  return (
    <>
      <div className="head">
        <h1>{project.title}</h1>
        <span className={`status ${project.status}`}>{project.status}</span>
      </div>
      <p className="muted">Led by {project.owner.name} · {project.owner.department} · {project.openings} open spot{project.openings > 1 ? "s" : ""}</p>
      <p className="prose">{project.description}</p>
      <Tags items={project.skillsNeeded} />
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="ok" role="status">{notice}</p>}

      <section>
        <h2>Team</h2>
        <ul className="list">
          <li><strong>{project.owner.name}</strong><span className="muted">Owner</span></li>
          {project.members.map((m) => (
            <li key={m._id}><strong>{m.name}</strong><span className="muted">{m.department} · Year {m.year}</span>
              {isOwner && <button className="btn ghost small" onClick={run(() => api(`/projects/${id}/members/${m._id}`, { method: "DELETE" }))}>Remove</button>}</li>
          ))}
        </ul>
      </section>

      {!isOwner && !isMember && (
        <section>
          {myRequest ? (
            <p>Your request is <span className={`status ${myRequest.status}`}>{myRequest.status}</span></p>
          ) : project.status === "open" ? (
            <form className="panel" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/projects/${id}/join`, { method: "POST", body: { message } }); setNotice("Request sent. The owner will review it."); })(); }}>
              <label>Tell the owner why you fit (optional)<textarea rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
              <button className="btn">Request to join</button>
            </form>
          ) : <p className="muted">This project is closed to new members.</p>}
        </section>
      )}

      {isMember && <button className="btn ghost" onClick={run(async () => { await api(`/projects/${id}/leave`, { method: "POST" }); nav("/projects"); })}>Leave project</button>}

      {isOwner && (
        <>
          <section>
            <h2>Join requests</h2>
            {requests.length === 0 ? <p className="empty">No pending requests.</p> : (
              <ul className="list">
                {requests.map((r) => (
                  <li key={r._id} className="request">
                    <div>
                      <strong>{r.student.name}</strong> <span className="muted">{r.student.department} · Year {r.student.year} · {r.student.email}</span>
                      {r.message && <p>{r.message}</p>}
                      <Tags items={r.student.skills} />
                    </div>
                    <div className="actions">
                      <button className="btn small" onClick={run(() => api(`/projects/${id}/requests/${r._id}`, { method: "PATCH", body: { status: "accepted" } }))}>Accept</button>
                      <button className="btn ghost small" onClick={run(() => api(`/projects/${id}/requests/${r._id}`, { method: "PATCH", body: { status: "rejected" } }))}>Reject</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="actions">
            <button className="btn ghost" onClick={run(() => api(`/projects/${id}`, { method: "PUT", body: { status: project.status === "open" ? "closed" : "open" } }))}>
              {project.status === "open" ? "Close recruitment" : "Reopen recruitment"}
            </button>
            <button className="btn danger" onClick={async () => { if (window.confirm("Delete this project and all its requests?")) { await api(`/projects/${id}`, { method: "DELETE" }); nav("/projects"); } }}>Delete project</button>
          </section>
        </>
      )}
    </>
  );
}

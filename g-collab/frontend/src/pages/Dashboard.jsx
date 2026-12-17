import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  useEffect(() => { api("/projects/mine").then(setData).catch(() => setData({ owned: [], joined: [], requests: [], pending: {} })); }, []);

  const pendingTotal = data ? Object.values(data.pending).reduce((a, b) => a + b, 0) : 0;
  return (
    <>
      <h1>Hi {user.name.split(" ")[0]}</h1>
      <div className="modules">
        <Link to="/projects" className="module">
          <h2>Find Teammates</h2>
          <p>Browse project posts, publish your own and invite people with the right skills.</p>
          {pendingTotal > 0 && <span className="badge">{pendingTotal} join request{pendingTotal > 1 ? "s" : ""} waiting</span>}
        </Link>
        <Link to="/wall" className="module wall-link">
          <h2>Community Wall</h2>
          <p>Pin a thought, question or project idea on the campus corkboard.</p>
        </Link>
      </div>

      <section>
        <h2>Your projects</h2>
        {!data ? <p className="muted">Loading…</p> : data.owned.length + data.joined.length === 0 ? (
          <p className="empty">You are not on any project yet. <Link to="/projects">Browse open projects</Link> or post your own.</p>
        ) : (
          <ul className="list">
            {data.owned.map((p) => (
              <li key={p._id}><Link to={`/projects/${p._id}`}>{p.title}</Link>
                <span className="muted">Owner · {p.status}</span>
                {data.pending[p._id] > 0 && <span className="badge">{data.pending[p._id]} pending</span>}</li>
            ))}
            {data.joined.map((p) => (
              <li key={p._id}><Link to={`/projects/${p._id}`}>{p.title}</Link><span className="muted">Member · led by {p.owner.name}</span></li>
            ))}
          </ul>
        )}
      </section>

      {data?.requests.length > 0 && (
        <section>
          <h2>Requests you sent</h2>
          <ul className="list">
            {data.requests.filter((r) => r.project).map((r) => (
              <li key={r._id}><Link to={`/projects/${r.project._id}`}>{r.project.title}</Link><span className={`status ${r.status}`}>{r.status}</span></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

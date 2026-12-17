import { useEffect, useState } from "react";
import { api } from "../api.js";
import Tags from "../components/Tags.jsx";

export default function Discover() {
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [students, setStudents] = useState(null);
  const [error, setError] = useState("");

  // Debounce: wait 300 ms after typing stops so we do not call the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (department.trim()) params.set("department", department.trim());
      api(`/students?${params}`).then((d) => { setStudents(d.students); setError(""); }).catch((e) => setError(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [q, department]);

  return (
    <>
      <h1>Students</h1>
      <div className="filters">
        <input aria-label="Search" placeholder="Search by name, skill or interest" value={q} onChange={(e) => setQ(e.target.value)} />
        <input aria-label="Department" placeholder="Department (exact, e.g. CSE)" value={department} onChange={(e) => setDepartment(e.target.value)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!students ? <p className="muted">Loading…</p> : students.length === 0 ? (
        <p className="empty">No students match. Try a different skill or clear the department filter.</p>
      ) : (
        <div className="grid">
          {students.map((s) => (
            <article className="card" key={s._id}>
              <h3>{s.name}</h3>
              <p className="muted">{s.department} · Year {s.year}</p>
              {s.bio && <p>{s.bio}</p>}
              <Tags items={s.skills} onClick={setQ} />
            </article>
          ))}
        </div>
      )}
    </>
  );
}

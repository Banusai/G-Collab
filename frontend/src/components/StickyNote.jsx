import { useState } from "react";
import { api } from "../api.js";

const LABELS = { thought: "Thought", question: "Question", idea: "Idea!", experience: "Experience", opinion: "Opinion", quote: "Quote", "project-idea": "Project idea", poll: "Poll" };
const REACTIONS = [["like", "👍"], ["love", "❤️"], ["idea", "💡"]];

export default function StickyNote({ note, draggable, dragging, onDragStart, onDragMove, onDragEnd, onChange, onDelete, variant }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.text);
  const [open, setOpen] = useState(false); // comments panel
  const [comments, setComments] = useState(null);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");

  const act = async (fn) => { setMsg(""); try { await fn(); } catch (e) { setMsg(e.message); } };

  const react = (type) => act(async () => onChange((await api(`/notes/${note._id}/react`, { method: "POST", body: { type } })).note));
  const vote = (i) => act(async () => onChange((await api(`/notes/${note._id}/vote`, { method: "POST", body: { option: i } })).note));
  const save = () => act(async () => { onChange((await api(`/notes/${note._id}`, { method: "PUT", body: { text: draft } })).note); setEditing(false); });
  const remove = () => act(async () => { if (window.confirm("Delete this note?")) { await api(`/notes/${note._id}`, { method: "DELETE" }); onDelete(note._id); } });
  const report = () => act(async () => { if (window.confirm("Report this note as inappropriate?")) setMsg((await api(`/notes/${note._id}/report`, { method: "POST" })).message); });

  const toggleComments = () => act(async () => {
    const next = !open; setOpen(next);
    if (next && !comments) setComments((await api(`/notes/${note._id}/comments`)).comments);
  });
  const addComment = (e) => { e.preventDefault(); act(async () => {
    const d = await api(`/notes/${note._id}/comments`, { method: "POST", body: { text: comment } });
    setComments([...(comments || []), d.comment]); setComment("");
    onChange({ ...note, comments: note.comments + 1 });
  }); };
  const delComment = (c) => act(async () => {
    await api(`/notes/${note._id}/comments/${c._id}`, { method: "DELETE" });
    setComments(comments.filter((x) => x._id !== c._id));
    onChange({ ...note, comments: Math.max(0, note.comments - 1) });
  });

  const style = { "--x": `${note.x}%`, "--y": `${note.y}px`, "--rot": `${note.rotation}deg` };

  return (
    <article
      className={`note ${note.color} v${variant} ${dragging ? "dragging" : ""} ${draggable ? "movable" : ""} ${open ? "open" : ""}`}
      style={style}
      onPointerDown={draggable ? (e) => { if (!e.target.closest("button,textarea,input,a")) onDragStart(e, note); } : undefined}
      onPointerMove={draggable ? (e) => onDragMove(e, note) : undefined}
      onPointerUp={draggable ? (e) => onDragEnd(e, note) : undefined}
      onPointerCancel={draggable ? (e) => onDragEnd(e, note) : undefined}
    >
      <div className="paper">
        <p className="note-type">{LABELS[note.type]}</p>

        {editing ? (
          <>
            <textarea className="note-edit" maxLength={280} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="note-actions"><button onClick={save}>Save</button><button onClick={() => { setEditing(false); setDraft(note.text); }}>Cancel</button></div>
          </>
        ) : <p className="note-text">{note.text}</p>}

        {note.poll && (
          <ul className="poll">
            {note.poll.options.map((o, i) => {
              const pct = note.poll.total ? Math.round((o.votes / note.poll.total) * 100) : 0;
              const voted = note.poll.myVote !== null;
              return (
                <li key={i}>
                  <button disabled={voted} onClick={() => vote(i)} className={note.poll.myVote === i ? "mine" : ""}>
                    <span className="bar" style={{ width: voted ? `${pct}%` : 0 }} />
                    <span className="label">{o.text}</span>{voted && <span className="pct">{pct}%</span>}
                  </button>
                </li>
              );
            })}
            <li className="muted-s">{note.poll.total} vote{note.poll.total === 1 ? "" : "s"}</li>
          </ul>
        )}

        <p className="note-by">— {note.anonymous ? "Anonymous student" : `${note.author?.name}${note.author?.department ? `, ${note.author.department}` : ""}`}{note.mine && note.anonymous ? " (you)" : ""}</p>

        <div className="note-bar">
          {REACTIONS.map(([t, icon]) => (
            <button key={t} className={note.myReaction === t ? "on" : ""} onClick={() => react(t)} aria-label={`${t} (${note.reactions[t] || 0})`} aria-pressed={note.myReaction === t}>
              {icon} {note.reactions[t] || 0}
            </button>
          ))}
          <button onClick={toggleComments} aria-expanded={open}>💬 {note.comments}</button>
          {note.mine ? (
            <>
              {!note.poll && <button onClick={() => setEditing(true)}>Edit</button>}
              <button onClick={remove}>Delete</button>
            </>
          ) : <button onClick={report}>Report</button>}
        </div>
        {msg && <p className="note-msg" role="status">{msg}</p>}

        {open && (
          <div className="comments">
            {comments === null ? <p>Loading…</p> : comments.map((c) => (
              <p key={c._id}><strong>{c.author?.name}:</strong> {c.text} {c.mine && <button className="x" onClick={() => delComment(c)} aria-label="Delete comment">×</button>}</p>
            ))}
            <form onSubmit={addComment}>
              <input required maxLength={300} placeholder="Add a comment" value={comment} onChange={(e) => setComment(e.target.value)} />
              <button>Post</button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}

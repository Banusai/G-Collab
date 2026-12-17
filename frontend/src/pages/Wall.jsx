import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import StickyNote from "../components/StickyNote.jsx";

const TYPES = [["thought", "Thought"], ["question", "Question"], ["idea", "Idea"], ["experience", "Experience"], ["opinion", "Opinion"], ["quote", "Quote"], ["project-idea", "Project idea"], ["poll", "Poll"]];
const COLORS = ["yellow", "pink", "blue", "green", "orange", "lavender"];
const blank = { text: "", type: "thought", color: "yellow", anonymous: false, pollOptions: ["", ""] };
const isDesktop = () => window.matchMedia("(min-width: 760px)").matches;

export default function Wall() {
  const [notes, setNotes] = useState(null);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState(null);
  const boardRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    api(`/notes${filter ? `?type=${filter}` : ""}`).then((d) => setNotes(d.notes)).catch((e) => { setError(e.message); setNotes([]); });
  }, [filter]);

  const replace = (n) => setNotes((list) => list.map((x) => (x._id === n._id ? { ...x, ...n } : x)));
  const remove = (id) => setNotes((list) => list.filter((x) => x._id !== id));

  async function publish(e) {
    e.preventDefault(); setError("");
    try {
      const body = {
        ...form,
        rotation: Number((Math.random() * 8 - 4).toFixed(1)),
        x: Math.round(4 + Math.random() * 70),
        y: Math.round(20 + Math.random() * 420),
      };
      const d = await api("/notes", { method: "POST", body });
      setNotes((list) => [d.note, ...list]);
      setForm(blank); setShowForm(false);
    } catch (err) { setError(err.message); }
  }

  // ----- Dragging (pointer events work for mouse, pen and touch) -----
  function onDragStart(e, note) {
    const rect = boardRef.current.getBoundingClientRect();
    drag.current = { id: note._id, sx: e.clientX, sy: e.clientY, ox: note.x, oy: note.y, w: rect.width, x: note.x, y: note.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragId(note._id);
  }
  function onDragMove(e, note) {
    const d = drag.current;
    if (!d || d.id !== note._id) return;
    d.x = Math.min(88, Math.max(0, d.ox + ((e.clientX - d.sx) / d.w) * 100));
    d.y = Math.max(0, d.oy + (e.clientY - d.sy));
    replace({ _id: note._id, x: d.x, y: d.y });
  }
  async function onDragEnd(e, note) {
    const d = drag.current;
    if (!d || d.id !== note._id) return;
    drag.current = null; setDragId(null);
    if (d.x === d.ox && d.y === d.oy) return;
    try { await api(`/notes/${note._id}/position`, { method: "PATCH", body: { x: Math.round(d.x * 10) / 10, y: Math.round(d.y) } }); }
    catch (err) { setError(err.message); }
  }

  const height = useMemo(() => Math.max(640, ...(notes || []).map((n) => n.y + 420)), [notes]);
  const setOpt = (i, v) => setForm({ ...form, pollOptions: form.pollOptions.map((o, j) => (j === i ? v : o)) });

  return (
    <>
      <div className="head">
        <h1>Community Wall</h1>
        <button className="btn" onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Pin a note"}</button>
      </div>

      {showForm && (
        <form className="panel" onSubmit={publish}>
          <div className="row">
            <label>Type<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <fieldset className="swatches"><legend>Colour</legend>
              {COLORS.map((c) => (
                <label key={c} className={`swatch ${c} ${form.color === c ? "on" : ""}`}>
                  <input type="radio" name="color" value={c} checked={form.color === c} onChange={() => setForm({ ...form, color: c })} /><span className="sr">{c}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <label>Your note<textarea required rows={3} maxLength={280} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /><small>{280 - form.text.length} characters left</small></label>
          {form.type === "poll" && (
            <div>
              {form.pollOptions.map((o, i) => <input key={i} className="opt" placeholder={`Option ${i + 1}`} maxLength={60} value={o} onChange={(e) => setOpt(i, e.target.value)} />)}
              {form.pollOptions.length < 5 && <button type="button" className="btn ghost small" onClick={() => setForm({ ...form, pollOptions: [...form.pollOptions, ""] })}>Add option</button>}
            </div>
          )}
          <label className="check"><input type="checkbox" checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} /> Post anonymously</label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn">Pin to the wall</button>
        </form>
      )}

      <div className="filters chips" role="group" aria-label="Filter notes">
        <button className={!filter ? "on" : ""} onClick={() => setFilter("")}>All</button>
        {TYPES.map(([v, l]) => <button key={v} className={filter === v ? "on" : ""} onClick={() => setFilter(v)}>{l}</button>)}
      </div>
      {!showForm && error && <p className="error" role="alert">{error}</p>}

      <div className="board" ref={boardRef} style={{ "--h": `${height}px` }}>
        {!notes ? <p className="board-msg">Loading…</p> : notes.length === 0 ? (
          <p className="board-msg">The wall is empty. Pin the first note.</p>
        ) : notes.map((n, i) => (
          <StickyNote key={n._id} note={n} variant={i % 4}
            draggable={n.mine && isDesktop()} dragging={dragId === n._id}
            onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd}
            onChange={replace} onDelete={remove} />
        ))}
      </div>
      <p className="muted hint">Drag your own notes to rearrange them. Others can only move theirs.</p>
    </>
  );
}

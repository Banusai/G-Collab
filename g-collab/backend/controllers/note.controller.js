const mongoose = require("mongoose");
const Note = require("../models/Note");
const Comment = require("../models/Comment");
const Reaction = require("../models/Reaction");
const asyncHandler = require("../utils/asyncHandler");
const { httpError } = require("../utils/httpError");

const REPORT_LIMIT = 3; // distinct reporters needed to auto-hide a note
const same = (a, b) => String(a) === String(b);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number(n)));

// Builds the public shape of notes. For anonymous notes the author is NEVER included,
// the only thing the client learns is `mine`, so the owner can still edit/delete.
async function serialize(notes, userId) {
  const ids = notes.map((n) => n._id);
  const [reactionCounts, myReactions, commentCounts] = await Promise.all([
    Reaction.aggregate([{ $match: { note: { $in: ids } } }, { $group: { _id: { note: "$note", type: "$type" }, n: { $sum: 1 } } }]),
    Reaction.find({ note: { $in: ids }, student: userId }),
    Comment.aggregate([{ $match: { note: { $in: ids } } }, { $group: { _id: "$note", n: { $sum: 1 } } }]),
  ]);
  const reactions = {};
  for (const r of reactionCounts) (reactions[r._id.note] ||= {})[r._id.type] = r.n;
  const mine = Object.fromEntries(myReactions.map((r) => [String(r.note), r.type]));
  const comments = Object.fromEntries(commentCounts.map((c) => [String(c._id), c.n]));

  return notes.map((n) => {
    const authorId = n.author?._id || n.author;
    let poll = null;
    if (n.poll) {
      const opts = n.poll.options.map((o) => ({ text: o.text, votes: o.voters.length }));
      const myVote = n.poll.options.findIndex((o) => o.voters.some((v) => same(v, userId)));
      poll = { options: opts, total: opts.reduce((s, o) => s + o.votes, 0), myVote: myVote === -1 ? null : myVote };
    }
    return {
      _id: n._id, type: n.type, text: n.text, color: n.color, rotation: n.rotation, x: n.x, y: n.y,
      anonymous: n.anonymous, createdAt: n.createdAt,
      author: n.anonymous ? null : { _id: authorId, name: n.author?.name, department: n.author?.department },
      mine: same(authorId, userId),
      reactions: reactions[n._id] || {}, myReaction: mine[String(n._id)] || null,
      comments: comments[String(n._id)] || 0,
      poll,
    };
  });
}

async function loadOwnNote(req) {
  const note = await Note.findById(req.params.id);
  if (!note) throw httpError(404, "Note not found");
  if (!same(note.author, req.user._id)) throw httpError(403, "You can only change your own notes");
  return note;
}

async function respond(res, noteId, userId, status = 200) {
  const note = await Note.findById(noteId).populate("author", "name department");
  const [out] = await serialize([note], userId);
  res.status(status).json({ note: out });
}

exports.list = asyncHandler(async (req, res) => {
  const filter = { hidden: false };
  if (req.query.type && Note.TYPES.includes(req.query.type)) filter.type = req.query.type;
  const notes = await Note.find(filter).populate("author", "name department").sort({ createdAt: -1 }).limit(100);
  res.json({ notes: await serialize(notes, req.user._id) });
});

exports.create = asyncHandler(async (req, res) => {
  const { text, type, color, anonymous, rotation, x, y, pollOptions } = req.body;
  const data = {
    author: req.user._id, text, type, color, anonymous: anonymous === true,
    rotation: clamp(rotation ?? 0, -6, 6), x: clamp(x ?? 5, 0, 100), y: clamp(y ?? 20, 0, 3000),
  };
  if (type === "poll") {
    const opts = (Array.isArray(pollOptions) ? pollOptions : []).map((t) => String(t).trim()).filter(Boolean);
    if (opts.length < 2 || opts.length > 5) throw httpError(400, "A poll needs 2 to 5 options");
    data.poll = { options: opts.map((t) => ({ text: t, voters: [] })) };
  }
  const note = await Note.create(data);
  await respond(res, note._id, req.user._id, 201);
});

exports.update = asyncHandler(async (req, res) => {
  const note = await loadOwnNote(req);
  if (req.body.text !== undefined) note.text = req.body.text;
  if (req.body.color !== undefined) note.color = req.body.color;
  await note.save();
  await respond(res, note._id, req.user._id);
});

exports.move = asyncHandler(async (req, res) => {
  const note = await loadOwnNote(req);
  note.x = clamp(req.body.x, 0, 100);
  note.y = clamp(req.body.y, 0, 3000);
  await note.save();
  res.json({ ok: true });
});

exports.remove = asyncHandler(async (req, res) => {
  const note = await loadOwnNote(req);
  await Promise.all([Comment.deleteMany({ note: note._id }), Reaction.deleteMany({ note: note._id }), note.deleteOne()]);
  res.json({ message: "Note deleted" });
});

exports.react = asyncHandler(async (req, res) => {
  const { type } = req.body;
  if (!["like", "love", "idea"].includes(type)) throw httpError(400, "Unknown reaction");
  if (!(await Note.exists({ _id: req.params.id, hidden: false }))) throw httpError(404, "Note not found");
  const key = { note: req.params.id, student: req.user._id };
  const existing = await Reaction.findOne(key);
  if (existing && existing.type === type) await existing.deleteOne();          // same reaction again = undo
  else if (existing) { existing.type = type; await existing.save(); }          // different reaction = switch
  else await Reaction.create({ ...key, type });
  await respond(res, req.params.id, req.user._id);
});

exports.vote = asyncHandler(async (req, res) => {
  const i = Number(req.body.option);
  const note = await Note.findOne({ _id: req.params.id, hidden: false });
  if (!note || !note.poll) throw httpError(404, "Poll not found");
  if (!Number.isInteger(i) || i < 0 || i >= note.poll.options.length) throw httpError(400, "Invalid option");
  // Atomic: the filter fails if this student already voted for any option, so double votes are impossible.
  const result = await Note.updateOne(
    { _id: note._id, "poll.options.voters": { $ne: req.user._id } },
    { $addToSet: { [`poll.options.${i}.voters`]: req.user._id } }
  );
  if (result.modifiedCount === 0) throw httpError(409, "You already voted in this poll");
  await respond(res, note._id, req.user._id);
});

exports.report = asyncHandler(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw httpError(404, "Note not found");
  if (same(note.author, req.user._id)) throw httpError(400, "You cannot report your own note");
  const updated = await Note.findByIdAndUpdate(note._id, { $addToSet: { reports: req.user._id } }, { new: true });
  if (updated.reports.length >= REPORT_LIMIT && !updated.hidden) await Note.updateOne({ _id: note._id }, { hidden: true });
  res.json({ message: "Thanks, this note was reported for review" });
});

exports.listComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ note: req.params.id }).populate("author", "name").sort({ createdAt: 1 }).limit(100);
  res.json({ comments: comments.map((c) => ({ _id: c._id, text: c.text, createdAt: c.createdAt, author: c.author, mine: same(c.author._id, req.user._id) })) });
});

exports.addComment = asyncHandler(async (req, res) => {
  if (!(await Note.exists({ _id: req.params.id, hidden: false }))) throw httpError(404, "Note not found");
  const c = await Comment.create({ note: req.params.id, author: req.user._id, text: req.body.text });
  res.status(201).json({ comment: { _id: c._id, text: c.text, createdAt: c.createdAt, author: { _id: req.user._id, name: req.user.name }, mine: true } });
});

exports.removeComment = asyncHandler(async (req, res) => {
  const c = await Comment.findOne({ _id: req.params.commentId, note: req.params.id });
  if (!c) throw httpError(404, "Comment not found");
  if (!same(c.author, req.user._id)) throw httpError(403, "You can only delete your own comments");
  await c.deleteOne();
  res.json({ message: "Comment deleted" });
});

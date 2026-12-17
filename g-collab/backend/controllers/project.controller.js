const Project = require("../models/Project");
const JoinRequest = require("../models/JoinRequest");
const asyncHandler = require("../utils/asyncHandler");
const { httpError, escapeRegex } = require("../utils/httpError");

const OWNER_FIELDS = "name department year";
const same = (a, b) => String(a) === String(b);

async function loadOwned(req) {
  const project = await Project.findById(req.params.id);
  if (!project) throw httpError(404, "Project not found");
  if (!same(project.owner, req.user._id)) throw httpError(403, "Only the project owner can do this");
  return project;
}

exports.create = asyncHandler(async (req, res) => {
  const { title, description, skillsNeeded, openings } = req.body;
  const project = await Project.create({ owner: req.user._id, title, description, skillsNeeded, openings });
  res.status(201).json({ project });
});

exports.list = asyncHandler(async (req, res) => {
  const { q, skill, status } = req.query;
  const filter = { status: status === "closed" ? "closed" : "open" };
  if (typeof q === "string" && q.trim()) {
    const r = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ title: r }, { description: r }, { skillsNeeded: r }];
  }
  if (typeof skill === "string" && skill.trim()) filter.skillsNeeded = skill.trim().toLowerCase();
  const projects = await Project.find(filter).populate("owner", OWNER_FIELDS).sort({ createdAt: -1 }).limit(60);
  res.json({ projects });
});

exports.mine = asyncHandler(async (req, res) => {
  const [owned, joined, requests] = await Promise.all([
    Project.find({ owner: req.user._id }).sort({ createdAt: -1 }),
    Project.find({ members: req.user._id }).populate("owner", OWNER_FIELDS).sort({ createdAt: -1 }),
    JoinRequest.find({ student: req.user._id }).populate("project", "title status").sort({ createdAt: -1 }),
  ]);
  // Pending-request counts for the owner's dashboard
  const counts = await JoinRequest.aggregate([
    { $match: { project: { $in: owned.map((p) => p._id) }, status: "pending" } },
    { $group: { _id: "$project", n: { $sum: 1 } } },
  ]);
  const pending = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ owned, joined, requests, pending });
});

exports.getOne = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate("owner", OWNER_FIELDS).populate("members", OWNER_FIELDS + " skills");
  if (!project) throw httpError(404, "Project not found");
  const isOwner = same(project.owner._id, req.user._id);
  const isMember = project.members.some((m) => same(m._id, req.user._id));
  const myRequest = isOwner || isMember ? null : await JoinRequest.findOne({ project: project._id, student: req.user._id });
  res.json({ project, isOwner, isMember, myRequest });
});

exports.update = asyncHandler(async (req, res) => {
  const project = await loadOwned(req);
  for (const f of ["title", "description", "skillsNeeded", "openings", "status"]) {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  }
  await project.save();
  res.json({ project });
});

exports.remove = asyncHandler(async (req, res) => {
  const project = await loadOwned(req);
  await Promise.all([JoinRequest.deleteMany({ project: project._id }), project.deleteOne()]);
  res.json({ message: "Project deleted" });
});

exports.join = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw httpError(404, "Project not found");
  if (project.status !== "open") throw httpError(400, "This project is closed");
  if (same(project.owner, req.user._id)) throw httpError(400, "You own this project");
  if (project.members.some((m) => same(m, req.user._id))) throw httpError(400, "You are already on this team");
  try {
    const request = await JoinRequest.create({ project: project._id, student: req.user._id, message: req.body.message });
    res.status(201).json({ request });
  } catch (err) {
    if (err.code === 11000) throw httpError(409, "You already sent a request for this project");
    throw err;
  }
});

exports.listRequests = asyncHandler(async (req, res) => {
  const project = await loadOwned(req);
  const requests = await JoinRequest.find({ project: project._id, status: "pending" })
    .populate("student", "name email department year skills bio")
    .sort({ createdAt: 1 });
  res.json({ requests });
});

exports.decide = asyncHandler(async (req, res) => {
  const project = await loadOwned(req);
  const { status } = req.body;
  if (!["accepted", "rejected"].includes(status)) throw httpError(400, "Status must be accepted or rejected");
  // Filtering on status:"pending" makes a double click or two tabs harmless: only one wins.
  const request = await JoinRequest.findOneAndUpdate(
    { _id: req.params.requestId, project: project._id, status: "pending" },
    { status },
    { new: true }
  );
  if (!request) throw httpError(404, "Request not found or already handled");
  if (status === "accepted") await Project.updateOne({ _id: project._id }, { $addToSet: { members: request.student } });
  res.json({ request });
});

exports.removeMember = asyncHandler(async (req, res) => {
  const project = await loadOwned(req);
  await Project.updateOne({ _id: project._id }, { $pull: { members: req.params.studentId } });
  await JoinRequest.deleteOne({ project: project._id, student: req.params.studentId }); // allows re-applying
  res.json({ message: "Member removed" });
});

exports.leave = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw httpError(404, "Project not found");
  await Project.updateOne({ _id: project._id }, { $pull: { members: req.user._id } });
  await JoinRequest.deleteOne({ project: project._id, student: req.user._id });
  res.json({ message: "You left the project" });
});

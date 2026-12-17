const Student = require("../models/Student");
const asyncHandler = require("../utils/asyncHandler");
const { httpError, escapeRegex } = require("../utils/httpError");

// Email is hidden from the public directory; owners see it on join requests.
exports.list = asyncHandler(async (req, res) => {
  const { q, skill, department, page } = req.query;
  const filter = { _id: { $ne: req.user._id } };
  if (typeof q === "string" && q.trim()) {
    const r = new RegExp(escapeRegex(q.trim()), "i");
    filter.$or = [{ name: r }, { department: r }, { skills: r }, { interests: r }];
  }
  if (typeof skill === "string" && skill.trim()) filter.skills = skill.trim().toLowerCase();
  if (typeof department === "string" && department.trim())
    filter.department = new RegExp(`^${escapeRegex(department.trim())}$`, "i");
  const limit = 24;
  const skip = (Math.max(parseInt(page) || 1, 1) - 1) * limit;
  const students = await Student.find(filter).select("-email").sort({ createdAt: -1 }).skip(skip).limit(limit);
  res.json({ students });
});

exports.getOne = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).select("-email");
  if (!student) throw httpError(404, "Student not found");
  res.json({ student });
});

exports.updateMe = asyncHandler(async (req, res) => {
  for (const f of ["name", "department", "year", "skills", "interests", "bio"]) {
    if (req.body[f] !== undefined) req.user[f] = req.body[f];
  }
  await req.user.save();
  res.json({ user: req.user });
});

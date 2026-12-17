const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const asyncHandler = require("../utils/asyncHandler");
const { httpError } = require("../utils/httpError");

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, department, year, skills, interests, bio } = req.body; // whitelist
  if (typeof email !== "string") throw httpError(400, "Email is required");
  if (typeof password !== "string" || password.length < 8) throw httpError(400, "Password must be at least 8 characters");
  try {
    const student = await Student.create({ name, email, password, department, year, skills, interests, bio });
    res.status(201).json({ token: sign(student._id), user: student });
  } catch (err) {
    if (err.code === 11000) throw httpError(409, "That email is already registered");
    throw err;
  }
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  // Reject non-strings so {"$gt": ""} cannot be injected into the query.
  if (typeof email !== "string" || typeof password !== "string") throw httpError(400, "Email and password are required");
  const student = await Student.findOne({ email: email.toLowerCase().trim() }).select("+password");
  // Same message for unknown email and wrong password: do not reveal which emails exist.
  if (!student || !(await student.comparePassword(password))) throw httpError(401, "Invalid email or password");
  res.json({ token: sign(student._id), user: student });
});

exports.me = (req, res) => res.json({ user: req.user });

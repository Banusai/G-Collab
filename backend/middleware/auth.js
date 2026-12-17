const jwt = require("jsonwebtoken");
const Student = require("../models/Student");

// Verifies the Bearer token and loads the student onto req.user.
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Not authenticated" });
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await Student.findById(id);
    if (!user) return res.status(401).json({ message: "Account no longer exists" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

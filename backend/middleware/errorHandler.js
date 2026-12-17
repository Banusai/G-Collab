module.exports = (err, req, res, next) => {
  if (err.name === "ValidationError")
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(", ") });
  if (err.code === 11000) return res.status(409).json({ message: "That record already exists" });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id or value" });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Server error" : err.message });
};

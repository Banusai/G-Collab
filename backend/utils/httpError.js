exports.httpError = (status, message) => Object.assign(new Error(message), { status });
exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Accepts an array or a comma-separated string; returns unique, lowercase, trimmed values.
exports.cleanList = (v) => {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return [...new Set(arr.map((x) => String(x).trim().toLowerCase()).filter(Boolean))].slice(0, 20);
};

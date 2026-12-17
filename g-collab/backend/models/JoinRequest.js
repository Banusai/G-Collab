const mongoose = require("mongoose");

const joinRequestSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    message: { type: String, trim: true, maxlength: 300, default: "" },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);
// One request per student per project, enforced by the database.
joinRequestSchema.index({ project: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("JoinRequest", joinRequestSchema);

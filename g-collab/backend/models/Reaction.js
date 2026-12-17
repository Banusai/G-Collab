const mongoose = require("mongoose");

const reactionSchema = new mongoose.Schema(
  {
    note: { type: mongoose.Schema.Types.ObjectId, ref: "Note", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    type: { type: String, enum: ["like", "love", "idea"], required: true },
  },
  { timestamps: true }
);
// A student has at most one reaction per note.
reactionSchema.index({ note: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Reaction", reactionSchema);

const mongoose = require("mongoose");
const { cleanList } = require("../utils/httpError");

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 100 },
    description: { type: String, required: [true, "Description is required"], trim: true, maxlength: 1000 },
    skillsNeeded: { type: [String], default: [], set: cleanList },
    openings: { type: Number, min: 1, max: 20, default: 1 },
    status: { type: String, enum: ["open", "closed"], default: "open", index: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }], // accepted students (owner not included)
  },
  { timestamps: true }
);
projectSchema.index({ skillsNeeded: 1 });

module.exports = mongoose.model("Project", projectSchema);

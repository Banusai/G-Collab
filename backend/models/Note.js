const mongoose = require("mongoose");

const TYPES = ["thought", "question", "idea", "experience", "opinion", "quote", "project-idea", "poll"];
const COLORS = ["yellow", "pink", "blue", "green", "orange", "lavender"];

const noteSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    anonymous: { type: Boolean, default: false },
    type: { type: String, enum: TYPES, default: "thought" },
    text: { type: String, required: [true, "Write something first"], trim: true, maxlength: 280 },
    color: { type: String, enum: COLORS, default: "yellow" },
    rotation: { type: Number, min: -6, max: 6, default: 0 },
    x: { type: Number, min: 0, max: 100, default: 5 },   // % of board width
    y: { type: Number, min: 0, max: 3000, default: 20 }, // px from board top
    poll: {
      type: new mongoose.Schema(
        { options: [{ text: { type: String, trim: true, maxlength: 60 }, voters: [{ type: mongoose.Schema.Types.ObjectId }] }] },
        { _id: false }
      ),
      default: undefined,
    },
    reports: [{ type: mongoose.Schema.Types.ObjectId }],
    hidden: { type: Boolean, default: false, index: true }, // auto-hidden after enough reports
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);
module.exports.TYPES = TYPES;
module.exports.COLORS = COLORS;

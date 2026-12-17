const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Comment",
  new mongoose.Schema(
    {
      note: { type: mongoose.Schema.Types.ObjectId, ref: "Note", required: true, index: true },
      author: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
      text: { type: String, required: [true, "Comment cannot be empty"], trim: true, maxlength: 300 },
    },
    { timestamps: true }
  )
);

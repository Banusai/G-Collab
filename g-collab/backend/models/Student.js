const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { cleanList } = require("../utils/httpError");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 80 },
    email: {
      type: String, required: [true, "Email is required"], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    department: { type: String, required: [true, "Department is required"], trim: true, maxlength: 60 },
    year: { type: Number, required: [true, "Academic year is required"], min: 1, max: 6 },
    skills: { type: [String], default: [], set: cleanList },
    interests: { type: [String], default: [], set: cleanList },
    bio: { type: String, maxlength: 300, default: "" },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.password; delete ret.__v; return ret; } },
  }
);

studentSchema.index({ skills: 1 });

// Hash only when the password is new/changed, otherwise every save() would re-hash the hash.
studentSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

studentSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model("Student", studentSchema);

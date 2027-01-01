const { Schema, model } = require("mongoose");

const UserSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    bio: { type: String, default: "", maxlength: 160 },
    starRepos: [{ type: Schema.Types.ObjectId, ref: "Repository" }],
  },
  { timestamps: true }
);

module.exports = model("User", UserSchema);

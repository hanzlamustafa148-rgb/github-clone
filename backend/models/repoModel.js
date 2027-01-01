const { Schema, model } = require("mongoose");

const RepositorySchema = new Schema(
  {
    name: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: "", maxlength: 200 },
    language: { type: String, default: "JavaScript" },
    isPublic: { type: Boolean, default: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);
RepositorySchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = model("Repository", RepositorySchema);

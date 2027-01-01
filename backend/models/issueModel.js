const { Schema, model } = require("mongoose");

const IssueSchema = new Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    repository: { type: Schema.Types.ObjectId, ref: "Repository", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = model("Issue", IssueSchema);

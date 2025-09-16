import mongoose from "mongoose";

const pdfSchema = new mongoose.Schema(
  {
    uuid: { type: String, required: true, unique: true }, // logical id used by frontend
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originalName: { type: String, required: true },
    filename: { type: String, required: true }, // actual stored filename
    path: { type: String, required: true }, // path on disk
    mimeType: { type: String },
    size: { type: Number },
    name: { type: String }, // optional user-chosen name/title (default to originalName)
    fullText: { type: String }, // extracted text for search
  },
  { timestamps: true }
);

// text index for search across PDF full text and names
pdfSchema.index({ fullText: "text", originalName: "text", name: "text" });

export const Pdf = mongoose.model("Pdf", pdfSchema);

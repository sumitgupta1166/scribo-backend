import mongoose from "mongoose";

const boundingRectSchema = new mongoose.Schema(
  {
    // use relative coordinates [0..1] or page coordinates depending on frontend
    x: Number,
    y: Number,
    width: Number,
    height: Number,
  },
  { _id: false }
);

const highlightSchema = new mongoose.Schema(
  {
    highlightId: { type: String, required: true, unique: true }, // UUID
    pdfUuid: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    page: { type: Number, required: true },
    text: { type: String, default: "" },
    boundingRect: { type: boundingRectSchema },
    metadata: { type: Object }, // optional extra data (timestamp, color, note etc.)
    
  },
  { timestamps: true }
);
highlightSchema.index({ text: "text" });
export const Highlight = mongoose.model("Highlight", highlightSchema);

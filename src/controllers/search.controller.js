import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Pdf } from "../models/pdf.model.js";
import { Highlight } from "../models/highlight.model.js";

/**
 * GET /api/v1/search?q=...
 * Searches user's PDFs (fullText + name) and highlights (text).
 */
const search = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").trim();
  if (q === "") return res.status(200).json(new ApiResponse(200, { pdfs: [], highlights: [] }, "No query"));

  // Use text search if index exists; fallback to regex
  const textSearchSupported = true; // we created text indexes on Pdf and Highlight

  const userId = req.user._id;

  // Search PDFs
  let pdfs = [];
  try {
    // use $text search
    pdfs = await Pdf.find({ owner: userId, $text: { $search: q } }, { score: { $meta: "textScore" } })
      .sort({ score: { $meta: "textScore" } })
      .limit(50)
      .select("-fullText"); // optionally exclude fullText in response
  } catch (err) {
    // fallback to regex
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    pdfs = await Pdf.find({ owner: userId, $or: [{ fullText: re }, { originalName: re }, { name: re }] }).limit(50);
  }

  // Search Highlights
  let highlights = [];
  try {
    highlights = await Highlight.find({ user: userId, $text: { $search: q } }, { score: { $meta: "textScore" } })
      .sort({ score: { $meta: "textScore" } })
      .limit(200);
  } catch (err) {
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    highlights = await Highlight.find({ user: userId, text: re }).limit(200);
  }

  return res.status(200).json(new ApiResponse(200, { pdfs, highlights }, "Search results"));
});

export { search };

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Highlight } from "../models/highlight.model.js";
import { v4 as uuidv4 } from "uuid";

/**
 * Create highlight
 * body: { pdfUuid, page, text, boundingRect, metadata }
 */
const createHighlight = asyncHandler(async (req, res) => {
  const { pdfUuid, page, text, boundingRect, metadata } = req.body;
  if (!pdfUuid || page === undefined) throw new ApiError(400, "pdfUuid and page are required");

  const highlight = new Highlight({
    highlightId: uuidv4(),
    pdfUuid,
    user: req.user._id,
    page,
    text,
    boundingRect,
    metadata
  });
  await highlight.save();
  return res.status(201).json(new ApiResponse(201, highlight, "Highlight created"));
});

const getHighlightsForPdf = asyncHandler(async (req, res) => {
  const { pdfUuid } = req.params;
  if (!pdfUuid) throw new ApiError(400, "pdfUuid is required");
  const highlights = await Highlight.find({ pdfUuid, user: req.user._id }).sort({ page: 1, createdAt: 1 });
  return res.status(200).json(new ApiResponse(200, highlights, "Highlights for PDF"));
});

const updateHighlight = asyncHandler(async (req, res) => {
  const { highlightId } = req.params;
  const patch = req.body;
  const highlight = await Highlight.findOne({ highlightId, user: req.user._id });
  if (!highlight) throw new ApiError(404, "Highlight not found");
  Object.assign(highlight, patch);
  await highlight.save();
  return res.status(200).json(new ApiResponse(200, highlight, "Highlight updated"));
});

const deleteHighlight = asyncHandler(async (req, res) => {
  const { highlightId } = req.params;
  const highlight = await Highlight.findOne({ highlightId, user: req.user._id });
  if (!highlight) throw new ApiError(404, "Highlight not found");
  await Highlight.deleteOne({ _id: highlight._id });
  return res.status(200).json(new ApiResponse(200, null, "Highlight deleted"));
});

export { createHighlight, getHighlightsForPdf, updateHighlight, deleteHighlight };

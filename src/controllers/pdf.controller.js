import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Pdf } from "../models/pdf.model.js";
import { Highlight } from "../models/highlight.model.js";
import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";
import { UPLOAD_DIR } from "../constants.js";

/**
 * Upload PDF (multer handles storage) — the file is already saved on disk.
 * Expect multer to put file at req.file
 */
const uploadPdf = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No file uploaded");
  const pdfUuid = uuidv4();

  // read file buffer and extract text
  let fullText = "";
  try {
    const buf = await fs.readFile(req.file.path);
    const parsed = await pdfParse(buf);
    fullText = parsed?.text || "";
  } catch (err) {
    console.warn("PDF parsing failed:", err?.message || err);
    // continue even if parsing fails
  }

  const fileRecord = new Pdf({
    uuid: pdfUuid,
    owner: req.user._id,
    originalName: req.file.originalname,
    filename: req.file.filename,
    path: req.file.path,
    mimeType: req.file.mimetype,
    size: req.file.size,
    name: req.file.originalname,
    fullText,
  });
  await fileRecord.save();
  return res.status(201).json(new ApiResponse(201, fileRecord, "PDF uploaded"));
});

const listPdfs = asyncHandler(async (req, res) => {
  const pdfs = await Pdf.find({ owner: req.user._id }).sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, pdfs, "User PDFs"));
});

const getPdfMetadata = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const pdf = await Pdf.findOne({ uuid, owner: req.user._id });
  if (!pdf) throw new ApiError(404, "PDF not found");
  return res.status(200).json(new ApiResponse(200, pdf, "PDF metadata"));
});

const servePdfFile = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const pdf = await Pdf.findOne({ uuid, owner: req.user._id });
  if (!pdf) throw new ApiError(404, "PDF not found");
  // resolve absolute path
  const absPath = path.resolve(pdf.path);
  // use res.sendFile
  return res.sendFile(absPath);
});

const renamePdf = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const { name } = req.body;
  if (!name) throw new ApiError(400, "name is required");
  const pdf = await Pdf.findOneAndUpdate(
    { uuid, owner: req.user._id },
    { name },
    { new: true }
  );
  if (!pdf) throw new ApiError(404, "PDF not found");
  return res.status(200).json(new ApiResponse(200, pdf, "PDF renamed"));
});

const deletePdf = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const pdf = await Pdf.findOne({ uuid, owner: req.user._id });
  if (!pdf) throw new ApiError(404, "PDF not found");

  // remove file from disk
  try {
    await fs.unlink(path.resolve(pdf.path));
  } catch (err) {
    // log but continue (file may already be missing)
    console.warn("Failed to unlink file:", err.message);
  }

  // remove pdf record
  await Pdf.deleteOne({ _id: pdf._id });

  // remove associated highlights
  await Highlight.deleteMany({ pdfUuid: uuid, user: req.user._id });

  return res.status(200).json(new ApiResponse(200, null, "PDF deleted"));
});

export {
  uploadPdf,
  listPdfs,
  getPdfMetadata,
  servePdfFile,
  renamePdf,
  deletePdf,
};

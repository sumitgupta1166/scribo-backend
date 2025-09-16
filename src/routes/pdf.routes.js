import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { UPLOAD_DIR } from "../constants.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
  uploadPdf,
  listPdfs,
  getPdfMetadata,
  servePdfFile,
  renamePdf,
  deletePdf
} from "../controllers/pdf.controller.js";

// ensure upload dir exists on import
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // store a unique filename to avoid collisions but do not expose actual name as UUID
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// accept only PDF files
const fileFilter = (req, file, cb) => {
  if (file.mimetype !== "application/pdf") {
    cb(new Error("Only PDF files are allowed"), false);
  } else {
    cb(null, true);
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB

const router = Router();

router.post("/upload", verifyJWT, upload.single("file"), uploadPdf);
router.get("/", verifyJWT, listPdfs);
router.get("/:uuid/metadata", verifyJWT, getPdfMetadata);
router.get("/:uuid/file", verifyJWT, servePdfFile);
router.put("/:uuid", verifyJWT, renamePdf);
router.delete("/:uuid", verifyJWT, deletePdf);

export default router;

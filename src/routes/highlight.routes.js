import { Router } from "express";
import {
  createHighlight,
  getHighlightsForPdf,
  updateHighlight,
  deleteHighlight
} from "../controllers/highlight.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", verifyJWT, createHighlight);
router.get("/:pdfUuid", verifyJWT, getHighlightsForPdf);
router.put("/:highlightId", verifyJWT, updateHighlight);
router.delete("/:highlightId", verifyJWT, deleteHighlight);

export default router;

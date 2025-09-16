import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import authRouter from "./routes/auth.routes.js";
import pdfRouter from "./routes/pdf.routes.js";
import highlightRouter from "./routes/highlight.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import searchRouter from "./routes/search.routes.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/pdfs", pdfRouter);
app.use("/api/v1/highlights", highlightRouter);
app.use("/api/v1/search", searchRouter);

app.get("/", (req, res) => res.json({ ok: true }));
app.use(errorHandler);

export { app };

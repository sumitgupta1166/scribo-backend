import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

import connectDB from "./db/index.js";
import { app } from "./app.js";
import { UPLOAD_DIR } from "./constants.js";
import fs from "fs/promises";
import path from "path";

const ensureUploadDir = async () => {
  try {
    await fs.mkdir(path.resolve(UPLOAD_DIR), { recursive: true });
    console.log("Upload dir ready:", path.resolve(UPLOAD_DIR));
  } catch (err) {
    console.error("Failed to create upload dir", err);
    process.exit(1);
  }
};

const start = async () => {
  await ensureUploadDir();
  await connectDB();
  const port = process.env.PORT || 8000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
};

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});

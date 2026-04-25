import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuid } from "uuid";
import { fileURLToPath } from "url";
import { db } from "../db.js";
import { authMiddleware } from "../auth.js";
import { extractQuestionsFromPdf } from "../extract.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, "..", "..", "uploads");

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^\w.-]/g, "_");
      cb(null, `${Date.now()}-${safe}`);
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") return cb(new Error("Only PDF allowed"));
    cb(null, true);
  },
});

const router = Router();
router.use(authMiddleware);

// List banks
router.get("/", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id, title, status, error_message, question_count, created_at FROM question_banks WHERE user_id = ? ORDER BY created_at DESC",
      [req.userId]
    );
    res.json({ banks: rows });
  } catch (e) { next(e); }
});

// Get single bank
router.get("/:id", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id, title, status, error_message, question_count, created_at FROM question_banks WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json({ bank: rows[0] });
  } catch (e) { next(e); }
});

// Upload PDF + start extraction
router.post("/upload", upload.single("pdf"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const id = uuid();
    const title = (req.body.title || req.file.originalname).replace(/\.pdf$/i, "");
    await db.query(
      "INSERT INTO question_banks (id, user_id, title, pdf_path, status) VALUES (?, ?, ?, ?, 'processing')",
      [id, req.userId, title, req.file.filename]
    );

    // Run extraction in the background
    extractQuestionsFromPdf({
      bankId: id,
      userId: req.userId,
      pdfFilePath: req.file.path,
    }).catch(async (err) => {
      console.error("Extraction failed:", err);
      await db.query(
        "UPDATE question_banks SET status='failed', error_message=? WHERE id=?",
        [err.message?.slice(0, 500) || "Unknown error", id]
      );
    });

    res.json({ bank: { id, title, status: "processing" } });
  } catch (e) { next(e); }
});

// Delete bank
router.delete("/:id", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT pdf_path FROM question_banks WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });

    if (rows[0].pdf_path) {
      const fp = path.join(uploadsDir, rows[0].pdf_path);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await db.query("DELETE FROM question_banks WHERE id = ? AND user_id = ?", [req.params.id, req.userId]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;

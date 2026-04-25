import { Router } from "express";
import { db } from "../db.js";
import { authMiddleware } from "../auth.js";

const router = Router();
router.use(authMiddleware);

// List questions for a bank
router.get("/", async (req, res, next) => {
  try {
    const { bank_id } = req.query;
    if (!bank_id) return res.status(400).json({ error: "bank_id required" });
    const [rows] = await db.query(
      "SELECT id, type, question, options, correct_answer, explanation, difficulty FROM questions WHERE bank_id = ? AND user_id = ? ORDER BY created_at",
      [bank_id, req.userId]
    );
    // options is JSON in MySQL, mysql2 parses automatically
    res.json({ questions: rows });
  } catch (e) { next(e); }
});

// Get specific questions by ids
router.post("/by-ids", async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || !ids.length) return res.json({ questions: [] });
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await db.query(
      `SELECT id, type, question, options, correct_answer, explanation, difficulty FROM questions WHERE id IN (${placeholders}) AND user_id = ?`,
      [...ids, req.userId]
    );
    res.json({ questions: rows });
  } catch (e) { next(e); }
});

export default router;

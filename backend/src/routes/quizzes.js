import { Router } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { authMiddleware } from "../auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT id, title, question_count, bank_id, created_at FROM quizzes WHERE user_id = ? ORDER BY created_at DESC",
      [req.userId]
    );
    res.json({ quizzes: rows });
  } catch (e) { next(e); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM quizzes WHERE id = ? AND user_id = ?",
      [req.params.id, req.userId]
    );
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json({ quiz: rows[0] });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const {
      bank_id, title, question_ids, question_count,
      time_limit_minutes, shuffle_questions, shuffle_answers, types,
    } = req.body;
    if (!bank_id || !title || !Array.isArray(question_ids) || !question_ids.length) {
      return res.status(400).json({ error: "Missing fields" });
    }
    const id = uuid();
    await db.query(
      `INSERT INTO quizzes (id, user_id, bank_id, title, question_ids, question_count, time_limit_minutes, shuffle_questions, shuffle_answers, types)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, req.userId, bank_id, title,
        JSON.stringify(question_ids),
        question_count,
        time_limit_minutes ?? null,
        shuffle_questions !== false,
        shuffle_answers !== false,
        JSON.stringify(types || []),
      ]
    );
    const [rows] = await db.query("SELECT * FROM quizzes WHERE id = ?", [id]);
    res.json({ quiz: rows[0] });
  } catch (e) { next(e); }
});

export default router;

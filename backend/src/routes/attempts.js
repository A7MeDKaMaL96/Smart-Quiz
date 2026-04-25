import { Router } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { authMiddleware } from "../auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res, next) => {
  try {
    const [rows] = await db.query(
      "SELECT quiz_id, score, total, duration_seconds, created_at FROM attempts WHERE user_id = ? ORDER BY created_at DESC",
      [req.userId]
    );
    res.json({ attempts: rows });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const { quiz_id, answers, score, total, duration_seconds } = req.body;
    if (!quiz_id || !Array.isArray(answers) || typeof total !== "number") {
      return res.status(400).json({ error: "Missing fields" });
    }
    const id = uuid();
    await db.query(
      "INSERT INTO attempts (id, user_id, quiz_id, answers, score, total, duration_seconds) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, req.userId, quiz_id, JSON.stringify(answers), score || 0, total, duration_seconds ?? null]
    );
    res.json({ attempt: { id, score, total } });
  } catch (e) { next(e); }
});

export default router;

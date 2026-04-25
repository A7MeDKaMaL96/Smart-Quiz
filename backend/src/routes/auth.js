import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { authMiddleware } from "../auth.js";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: "Email and password (6+ chars) required" });
    }
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) return res.status(409).json({ error: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const id = uuid();
    await db.query("INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)", [id, email, hash]);

    const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: "30d" });
    res.json({ token, user: { id, email } });
  } catch (e) { next(e); }
});

router.post("/signin", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });
    const [rows] = await db.query("SELECT id, email, password_hash FROM users WHERE email = ?", [email]);
    if (!rows.length) return res.status(401).json({ error: "Invalid credentials" });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "30d" });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (e) { next(e); }
});

router.get("/me", authMiddleware, async (req, res, next) => {
  try {
    const [rows] = await db.query("SELECT id, email FROM users WHERE id = ?", [req.userId]);
    if (!rows.length) return res.status(404).json({ error: "Not found" });
    res.json({ user: rows[0] });
  } catch (e) { next(e); }
});

export default router;

import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.js";
import banksRoutes from "./routes/banks.js";
import questionsRoutes from "./routes/questions.js";
import quizzesRoutes from "./routes/quizzes.js";
import attemptsRoutes from "./routes/attempts.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// تأكد إن مجلد الـ uploads موجود
const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/", (_, res) => res.json({ ok: true, name: "QuizForge API" }));

app.use("/api/auth", authRoutes);
app.use("/api/banks", banksRoutes);
app.use("/api/questions", questionsRoutes);
app.use("/api/quizzes", quizzesRoutes);
app.use("/api/attempts", attemptsRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ QuizForge API on http://localhost:${PORT}`));

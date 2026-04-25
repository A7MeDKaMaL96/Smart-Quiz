// PDF text extraction + AI question extraction via Google Gemini
import fs from "fs";
import { v4 as uuid } from "uuid";
import { createRequire } from "module";
import { db } from "./db.js";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const PROMPT = `أنت مساعد لاستخراج أسئلة من نصوص امتحانات.
استخرج كل الأسئلة من النص التالي وأرجعها بصيغة JSON فقط.

كل سؤال لازم يكون object بالشكل ده:
{
  "type": "mcq" | "true_false" | "fill_blank",
  "question": "نص السؤال",
  "options": ["A", "B", "C", "D"] (للـ mcq فقط - 4 اختيارات على الأقل),
  "correct_answer": "الإجابة الصحيحة (نفس نص الـ option للـ mcq، 'true' أو 'false' للـ true_false)",
  "explanation": "شرح اختياري" (optional),
  "difficulty": "easy" | "medium" | "hard" (optional)
}

أرجع JSON array فقط، بدون أي نص آخر، بدون markdown code blocks.`;

export async function extractQuestionsFromPdf({ bankId, userId, pdfFilePath }) {
  // 1. Extract text from PDF
  const buffer = fs.readFileSync(pdfFilePath);
  const parsed = await pdfParse(buffer);
  const text = parsed.text?.trim();
  if (!text) throw new Error("PDF appears to be empty or image-only");

  // Limit text size (Gemini has context limits)
  const truncated = text.length > 100000 ? text.slice(0, 100000) : text;

  // 2. Call Gemini API
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set in .env");

  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: `${PROMPT}\n\n=== النص ===\n${truncated}` }],
      }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error: ${response.status} ${errText.slice(0, 300)}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Empty response from Gemini");

  // 3. Parse JSON
  let questions;
  try {
    questions = JSON.parse(rawText);
  } catch {
    // Try to extract JSON from markdown
    const match = rawText.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Failed to parse Gemini JSON response");
    questions = JSON.parse(match[0]);
  }

  if (!Array.isArray(questions) || !questions.length) {
    throw new Error("No questions extracted");
  }

  // 4. Insert questions
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const q of questions) {
      if (!q.question || !q.correct_answer) continue;
      const validType = ["mcq", "true_false", "fill_blank"].includes(q.type) ? q.type : "mcq";
      await conn.query(
        `INSERT INTO questions (id, bank_id, user_id, type, question, options, correct_answer, explanation, difficulty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuid(), bankId, userId, validType,
          String(q.question).slice(0, 5000),
          q.options ? JSON.stringify(q.options) : null,
          String(q.correct_answer).slice(0, 2000),
          q.explanation?.slice(0, 2000) || null,
          q.difficulty || null,
        ]
      );
    }
    await conn.query(
      "UPDATE question_banks SET status='ready', question_count=? WHERE id=?",
      [questions.length, bankId]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { RequireAuth } from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Timer, Trophy, Play, History, RefreshCcw } from "lucide-react";

type Quiz = { id: string; title: string; question_ids: string[]; question_count: number; time_limit_minutes: number | null; shuffle_questions: number | boolean; shuffle_answers: number | boolean; bank_id: string; };
type Q = { id: string; type: string; question: string; options: string[] | null; correct_answer: string; explanation: string | null; };
type Att = { quiz_id: string; score: number; total: number; duration_seconds: number | null; created_at: string; };

type View = "intro" | "taking" | "results";

function QuizView() {
  const { quizId } = useParams<{ quizId: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [attempts, setAttempts] = useState<Att[]>([]);
  const [view, setView] = useState<View>("intro");
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Q[]>([]);
  const [optionOrders, setOptionOrders] = useState<Record<string, string[]>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{ score: number; total: number; items: { q: Q; given: string }[] } | null>(null);

  async function loadAll() {
    if (!quizId) return;
    try {
      const { quiz } = await api.getQuiz(quizId);
      // question_ids comes as a JSON string from MySQL; parse if needed
      const ids = typeof quiz.question_ids === "string" ? JSON.parse(quiz.question_ids) : quiz.question_ids;
      setQuiz({ ...quiz, question_ids: ids });
      const { questions } = await api.getQuestionsByIds(ids);
      setQuestions(questions);
      const { attempts } = await api.listAttempts();
      setAttempts(attempts.filter((a: Att) => a.quiz_id === quizId));
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadAll(); }, [quizId]);

  const submitRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (view !== "taking" || secondsLeft === null) return;
    if (secondsLeft <= 0) { submitRef.current(); return; }
    const id = setTimeout(() => setSecondsLeft((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft, view]);

  function startQuiz() {
    if (!quiz) return;
    const qById = new Map(questions.map((q) => [q.id, q]));
    let ordered = quiz.question_ids.map((id) => qById.get(id)).filter((q): q is Q => Boolean(q));
    if (quiz.shuffle_questions) ordered = [...ordered].sort(() => Math.random() - 0.5);
    const opts: Record<string, string[]> = {};
    for (const q of ordered) {
      if (q.options && q.options.length > 0) {
        opts[q.id] = quiz.shuffle_answers ? [...q.options].sort(() => Math.random() - 0.5) : q.options;
      }
    }
    setOrder(ordered); setOptionOrders(opts); setAnswers({}); setCurrent(0);
    setStartedAt(Date.now());
    setSecondsLeft(quiz.time_limit_minutes ? quiz.time_limit_minutes * 60 : null);
    setView("taking");
  }

  async function submit() {
    if (!quiz || submitting) return;
    setSubmitting(true);
    let score = 0;
    const items: { q: Q; given: string }[] = [];
    const recordedAnswers: any[] = [];
    for (const q of order) {
      const given = (answers[q.id] ?? "").trim();
      const isCorrect = matches(given, q.correct_answer);
      if (isCorrect) score++;
      items.push({ q, given });
      recordedAnswers.push({ questionId: q.id, given, correct: q.correct_answer, isCorrect });
    }
    const duration = startedAt ? Math.round((Date.now() - startedAt) / 1000) : null;
    try {
      await api.createAttempt({ quiz_id: quiz.id, score, total: order.length, answers: recordedAnswers, duration_seconds: duration });
    } catch (e: any) { toast.error(e.message); }
    setLastResult({ score, total: order.length, items });
    setView("results");
    setSubmitting(false);
    loadAll();
  }
  submitRef.current = submit;

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (!quiz) return (
    <main className="max-w-2xl mx-auto px-4 py-20 text-center">
      <p>Quiz not found.</p>
      <Link to="/dashboard" className="mt-4 inline-block px-4 py-2 rounded-md border border-border">Back</Link>
    </main>
  );

  if (view === "intro") return <Intro quiz={quiz} attempts={attempts} onStart={startQuiz} />;
  if (view === "results" && lastResult) return <Results result={lastResult} onRetake={startQuiz} quizTitle={quiz.title} />;

  const q = order[current];
  const total = order.length;
  const progress = ((current + 1) / total) * 100;

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-muted-foreground">Question {current + 1} of {total}</span>
        {secondsLeft !== null && (
          <span className={`flex items-center gap-1.5 text-sm font-mono px-3 py-1 rounded-md ${secondsLeft < 30 ? "text-destructive bg-destructive/10" : "text-muted-foreground bg-card"}`}>
            <Timer className="w-3.5 h-3.5" /> {formatTime(secondsLeft)}
          </span>
        )}
      </div>
      <div className="h-1.5 mb-6 rounded-full bg-muted overflow-hidden"><div className="h-full bg-gradient-primary transition-all" style={{ width: `${progress}%` }} /></div>

      <div className="rounded-xl border border-border bg-gradient-card p-6 shadow-elegant">
        <h2 className="text-lg font-semibold leading-relaxed mb-6">{q.question}</h2>
        {q.type === "fill_blank" ? (
          <input placeholder="Type your answer…" value={answers[q.id] ?? ""}
            onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} autoFocus
            className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
        ) : (
          <div className="space-y-2">
            {(optionOrders[q.id] ?? q.options ?? []).map((opt) => {
              const selected = answers[q.id] === opt;
              return (
                <button key={opt} type="button" onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-smooth ${selected ? "border-primary bg-primary/15" : "border-border bg-card hover:border-primary/40"}`}>
                  {opt}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-6">
        <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}
          className="px-4 py-2 rounded-md border border-border flex items-center disabled:opacity-50 hover:border-primary/40 transition-smooth">
          <ChevronLeft className="w-4 h-4 mr-1" /> Previous
        </button>
        {current < total - 1 ? (
          <button onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))} className="px-4 py-2 rounded-md bg-primary text-primary-foreground flex items-center font-medium">
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        ) : (
          <button onClick={submit} disabled={submitting} className="px-4 py-2 rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-medium flex items-center disabled:opacity-50">
            {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Submit quiz
          </button>
        )}
      </div>
    </main>
  );
}

function Intro({ quiz, attempts, onStart }: { quiz: Quiz; attempts: Att[]; onStart: () => void }) {
  const best = useMemo(() => attempts.length === 0 ? null : attempts.reduce((b, a) => a.score / a.total > b.score / b.total ? a : b), [attempts]);
  const avg = attempts.length ? Math.round((attempts.reduce((s, a) => s + a.score / a.total, 0) / attempts.length) * 100) : null;
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to dashboard
      </Link>
      <div className="rounded-xl border border-border bg-gradient-card p-8 shadow-elegant text-center">
        <h1 className="text-3xl font-bold">{quiz.title}</h1>
        <p className="text-muted-foreground mt-2">{quiz.question_count} questions{quiz.time_limit_minutes ? ` · ${quiz.time_limit_minutes} min limit` : " · No time limit"}</p>
        {(best || avg !== null) && (
          <div className="grid grid-cols-2 gap-3 mt-6 text-left">
            <Stat icon={<Trophy className="w-4 h-4 text-warning" />} label="Best score" value={best ? `${best.score}/${best.total} (${Math.round((best.score / best.total) * 100)}%)` : "—"} />
            <Stat icon={<History className="w-4 h-4 text-primary-glow" />} label="Attempts" value={`${attempts.length} · avg ${avg}%`} />
          </div>
        )}
        <button onClick={onStart} className="mt-8 px-6 py-3 rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-semibold inline-flex items-center">
          <Play className="w-4 h-4 mr-2" /> {attempts.length > 0 ? "Retake quiz" : "Start quiz"}
        </button>
      </div>
      {attempts.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold mb-3 text-muted-foreground">Past attempts</h2>
          <div className="space-y-2">
            {attempts.slice(0, 10).map((a, i) => {
              const pct = Math.round((a.score / a.total) * 100);
              return (
                <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-card/60 px-4 py-2.5 text-sm">
                  <span className="text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
                  <span className="font-semibold">{a.score}/{a.total}{" "}
                    <span className={pct >= 70 ? "text-success" : pct >= 50 ? "text-warning" : "text-destructive"}>({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/60 p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{icon}{label}</div>
      <div className="font-semibold mt-1">{value}</div>
    </div>
  );
}

function Results({ result, onRetake, quizTitle }: { result: { score: number; total: number; items: { q: Q; given: string }[] }; onRetake: () => void; quizTitle: string }) {
  const navigate = useNavigate();
  const pct = Math.round((result.score / result.total) * 100);
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <div className="rounded-xl border border-border bg-gradient-card p-8 text-center shadow-elegant">
        <p className="text-sm text-muted-foreground">{quizTitle}</p>
        <h1 className="text-5xl font-bold mt-2 text-gradient">{result.score} / {result.total}</h1>
        <p className={`mt-2 text-lg font-semibold ${pct >= 70 ? "text-success" : pct >= 50 ? "text-warning" : "text-destructive"}`}>{pct}%</p>
        <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
          <button onClick={onRetake} className="px-4 py-2 rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-medium flex items-center">
            <RefreshCcw className="w-4 h-4 mr-2" /> Retake
          </button>
          <button onClick={() => navigate("/dashboard")} className="px-4 py-2 rounded-md border border-border hover:border-primary/40 transition-smooth">
            Back to dashboard
          </button>
        </div>
      </div>
      <h2 className="text-lg font-semibold mt-10 mb-4">Review</h2>
      <div className="space-y-3">
        {result.items.map(({ q, given }, i) => {
          const isCorrect = matches(given, q.correct_answer);
          return (
            <div key={q.id} className={`rounded-xl border p-5 ${isCorrect ? "border-success/40 bg-success/5" : "border-destructive/40 bg-destructive/5"}`}>
              <div className="text-xs text-muted-foreground mb-2">Question {i + 1}</div>
              <div className="font-medium">{q.question}</div>
              <div className="mt-3 grid gap-1.5 text-sm">
                <Row label="Your answer" value={given || "— (no answer)"} tone={isCorrect ? "success" : "destructive"} />
                {!isCorrect && <Row label="Correct" value={q.correct_answer} tone="success" />}
                {q.explanation && <div className="text-xs text-muted-foreground mt-2 border-t border-border pt-2">💡 {q.explanation}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone: "success" | "destructive" }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-muted-foreground w-24 shrink-0">{label}:</span>
      <span className={tone === "success" ? "text-success" : "text-destructive"}>{value}</span>
    </div>
  );
}

function matches(given: string, correct: string) { return given.trim().toLowerCase() === correct.trim().toLowerCase(); }
function formatTime(s: number) { const m = Math.floor(s / 60); const r = s % 60; return `${m}:${r.toString().padStart(2, "0")}`; }

export default function QuizPage() { return <RequireAuth><QuizView /></RequireAuth>; }

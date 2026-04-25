import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { RequireAuth } from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Sparkles, ListChecks, Wand2 } from "lucide-react";

type Q = { id: string; type: string; question: string };
type Bank = { id: string; title: string; question_count: number };

const TYPE_LABELS: Record<string, string> = {
  mcq: "Multiple choice", true_false: "True / False", fill_blank: "Fill in the blank",
};

function BankView() {
  const { bankId } = useParams<{ bankId: string }>();
  const [searchParams] = useSearchParams();
  const selectedParam = searchParams.get("selected");
  const navigate = useNavigate();
  const [bank, setBank] = useState<Bank | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [count, setCount] = useState(10);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [timeLimit, setTimeLimit] = useState<number | "">(15);
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleA, setShuffleA] = useState(true);
  const [title, setTitle] = useState("");
  const [generating, setGenerating] = useState(false);
  const [mode, setMode] = useState<"auto" | "manual">(selectedParam ? "manual" : "auto");

  const manualIds = useMemo(() => selectedParam ? selectedParam.split(",").filter(Boolean) : [], [selectedParam]);

  useEffect(() => {
    if (!bankId) return;
    (async () => {
      try {
        const [{ bank }, { questions }] = await Promise.all([api.getBank(bankId), api.listQuestions(bankId)]);
        setBank(bank); setTitle(`${bank.title} — Quiz`);
        setQuestions(questions);
        const types = Array.from(new Set(questions.map((q: Q) => q.type)));
        setSelectedTypes(types);
        setCount(Math.min(10, questions.length || 10));
      } catch (e: any) { toast.error(e.message); }
    })();
  }, [bankId]);

  const availableTypes = useMemo(() => Array.from(new Set(questions.map((q) => q.type))), [questions]);
  const matching = useMemo(() => questions.filter((q) => selectedTypes.includes(q.type)), [questions, selectedTypes]);
  const max = matching.length;
  const manualQuestions = useMemo<Q[]>(() => {
    if (manualIds.length === 0) return [];
    const map = new Map(questions.map((q) => [q.id, q]));
    return manualIds.map((id) => map.get(id)).filter((q): q is Q => Boolean(q));
  }, [manualIds, questions]);

  function toggleType(t: string) { setSelectedTypes((c) => c.includes(t) ? c.filter((x) => x !== t) : [...c, t]); }

  async function generate() {
    if (!bankId) return;
    let ids: string[];
    if (mode === "manual") {
      if (manualQuestions.length === 0) { toast.error("No questions selected"); return; }
      ids = Array.from(new Set(manualQuestions.map((q) => q.id)));
    } else {
      if (selectedTypes.length === 0) { toast.error("Pick at least one question type"); return; }
      if (matching.length === 0) { toast.error("No questions match"); return; }
      ids = Array.from(new Set([...matching].sort(() => Math.random() - 0.5).slice(0, Math.min(count, matching.length)).map((q) => q.id)));
    }
    setGenerating(true);
    try {
      const types = mode === "manual" ? Array.from(new Set(manualQuestions.map((q) => q.type))) : selectedTypes;
      const { quiz } = await api.createQuiz({
        bank_id: bankId, title: title || "Untitled quiz",
        question_ids: ids, question_count: ids.length,
        time_limit_minutes: timeLimit === "" ? null : Number(timeLimit),
        shuffle_questions: shuffleQ, shuffle_answers: shuffleA, types,
      });
      toast.success("Quiz created");
      navigate(`/quiz/${quiz.id}`);
    } catch (e: any) { toast.error(e.message); } finally { setGenerating(false); }
  }

  if (!bank) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to dashboard
      </Link>
      <h1 className="text-3xl font-bold">{bank.title}</h1>
      <p className="text-sm text-muted-foreground mt-1">{bank.question_count} questions · Configure your quiz</p>

      <div className="mt-6">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted max-w-sm mb-6">
          <button onClick={() => setMode("auto")} className={`py-2 px-3 text-sm rounded flex items-center justify-center transition-smooth ${mode === "auto" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            <Wand2 className="w-4 h-4 mr-1.5" /> Auto
          </button>
          <button onClick={() => setMode("manual")} className={`py-2 px-3 text-sm rounded flex items-center justify-center transition-smooth ${mode === "manual" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            <ListChecks className="w-4 h-4 mr-1.5" /> Manual
          </button>
        </div>

        <div className="space-y-6 rounded-xl border border-border bg-gradient-card p-6 shadow-elegant">
          <div className="space-y-2">
            <label className="text-sm font-medium">Quiz title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
          </div>

          {mode === "auto" ? (
            <>
              <div className="space-y-3">
                <label className="text-sm font-medium">Question types</label>
                <div className="flex flex-wrap gap-2">
                  {availableTypes.map((t) => {
                    const active = selectedTypes.includes(t);
                    const n = questions.filter((q) => q.type === t).length;
                    return (
                      <button key={t} type="button" onClick={() => toggleType(t)}
                        className={`px-3 py-1.5 rounded-md text-sm border transition-smooth ${active ? "bg-primary/20 border-primary/60" : "bg-card border-border text-muted-foreground hover:border-primary/40"}`}>
                        {TYPE_LABELS[t] ?? t} <span className="opacity-60">({n})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <label className="text-sm font-medium">Number of questions</label>
                  <span className="text-sm text-muted-foreground">{Math.min(count, max)} / {max}</span>
                </div>
                <input type="range" min={1} max={Math.max(1, max)} value={Math.min(count, Math.max(1, max))}
                  onChange={(e) => setCount(Number(e.target.value))} className="w-full accent-primary" />
              </div>
            </>
          ) : (
            manualQuestions.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-sm text-muted-foreground mb-4">No questions selected. Browse the bank.</p>
                <Link to={`/banks/${bankId}/questions`} className="inline-flex items-center px-4 py-2 rounded-md bg-gradient-primary shadow-glow text-primary-foreground text-sm font-medium">
                  <ListChecks className="w-4 h-4 mr-1.5" /> Browse questions
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Selected ({manualQuestions.length})</label>
                  <Link to={`/banks/${bankId}/questions`} className="text-xs text-muted-foreground hover:text-foreground">Edit selection</Link>
                </div>
                <ol className="rounded-lg border border-border bg-card/60 divide-y divide-border max-h-64 overflow-auto">
                  {manualQuestions.map((q, i) => (
                    <li key={q.id} className="px-3 py-2 text-sm flex gap-3">
                      <span className="text-muted-foreground shrink-0 tabular-nums">{i + 1}.</span>
                      <span className="line-clamp-1">{q.question}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Time limit (min)</label>
              <input type="number" min={0} value={timeLimit} placeholder="No limit"
                onChange={(e) => setTimeLimit(e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
              <p className="text-xs text-muted-foreground">Empty = no limit</p>
            </div>
            <div className="space-y-3 pt-2">
              <ToggleRow label="Shuffle questions" checked={shuffleQ} onChange={setShuffleQ} />
              <ToggleRow label="Shuffle answers" checked={shuffleA} onChange={setShuffleA} />
            </div>
          </div>
        </div>

        <button onClick={generate} disabled={generating || (mode === "manual" && manualQuestions.length === 0)}
          className="w-full mt-6 py-3 rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-semibold flex items-center justify-center disabled:opacity-50">
          {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
          Generate quiz
        </button>
      </div>
    </main>
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-sm">{label}</span>
      <button type="button" onClick={() => onChange(!checked)}
        className={`w-10 h-5 rounded-full relative transition-smooth ${checked ? "bg-primary" : "bg-muted"}`}>
        <span className={`absolute top-0.5 ${checked ? "left-5" : "left-0.5"} w-4 h-4 bg-white rounded-full transition-all`} />
      </button>
    </label>
  );
}

export default function BankPage() { return <RequireAuth><BankView /></RequireAuth>; }

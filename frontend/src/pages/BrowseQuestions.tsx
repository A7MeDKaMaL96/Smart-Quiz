import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { RequireAuth } from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Search, Eye, Sparkles, CheckSquare, Square, X } from "lucide-react";

type Q = { id: string; type: string; question: string; options: string[] | null; correct_answer: string; explanation: string | null; difficulty: string | null; };
type Bank = { id: string; title: string; question_count: number };

const TYPE_LABELS: Record<string, string> = { mcq: "Multiple choice", true_false: "True / False", fill_blank: "Fill in the blank" };
const TYPE_TONES: Record<string, string> = {
  mcq: "bg-primary/15 text-primary-foreground border-primary/30",
  true_false: "bg-success/15 text-success border-success/30",
  fill_blank: "bg-warning/15 text-warning border-warning/30",
};

function BrowseView() {
  const { bankId } = useParams<{ bankId: string }>();
  const navigate = useNavigate();
  const [bank, setBank] = useState<Bank | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTypes, setActiveTypes] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<Q | null>(null);

  useEffect(() => {
    if (!bankId) return;
    (async () => {
      try {
        const [{ bank }, { questions }] = await Promise.all([api.getBank(bankId), api.listQuestions(bankId)]);
        setBank(bank); setQuestions(questions);
        setActiveTypes(Array.from(new Set(questions.map((q: Q) => q.type))));
      } catch (e: any) { toast.error(e.message); }
      finally { setLoading(false); }
    })();
  }, [bankId]);

  const availableTypes = useMemo(() => Array.from(new Set(questions.map((q) => q.type))), [questions]);
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (!activeTypes.includes(q.type)) return false;
      if (!s) return true;
      return q.question.toLowerCase().includes(s) || q.correct_answer.toLowerCase().includes(s) || (q.options ?? []).some((o) => o.toLowerCase().includes(s));
    });
  }, [questions, search, activeTypes]);
  const allFilteredSelected = filtered.length > 0 && filtered.every((q) => selected.has(q.id));

  function toggleType(t: string) { setActiveTypes((c) => c.includes(t) ? c.filter((x) => x !== t) : [...c, t]); }
  function toggleOne(id: string) { setSelected((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  function toggleAllFiltered() {
    setSelected((c) => { const n = new Set(c); if (allFilteredSelected) for (const q of filtered) n.delete(q.id); else for (const q of filtered) n.add(q.id); return n; });
  }
  function buildQuiz() {
    if (selected.size === 0) { toast.error("Pick at least one question"); return; }
    navigate(`/banks/${bankId}?selected=${Array.from(selected).join(",")}`);
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 pb-32">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to dashboard
      </Link>

      <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">{bank?.title ?? "Question bank"}</h1>
          <p className="text-sm text-muted-foreground mt-1">Browse, filter, preview and pick questions.</p>
        </div>
        <Link to={`/banks/${bankId}`} className="px-3 py-1.5 text-sm rounded-md border border-border hover:border-primary/50 flex items-center transition-smooth">
          <Sparkles className="w-4 h-4 mr-1.5" /> Auto-generate
        </Link>
      </div>

      <div className="rounded-xl border border-border bg-gradient-card p-4 shadow-elegant space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
        </div>
        <div className="flex flex-wrap gap-2">
          {availableTypes.map((t) => {
            const active = activeTypes.includes(t);
            const n = questions.filter((q) => q.type === t).length;
            return (
              <button key={t} onClick={() => toggleType(t)}
                className={`px-3 py-1.5 rounded-md text-sm border transition-smooth ${active ? "bg-primary/20 border-primary/60" : "bg-card border-border text-muted-foreground hover:border-primary/40"}`}>
                {TYPE_LABELS[t] ?? t} <span className="opacity-60">({n})</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-border">
          <div className="text-sm text-muted-foreground">
            Showing <span className="text-foreground font-medium">{filtered.length}</span> of {questions.length} · {selected.size} selected
          </div>
          <button onClick={toggleAllFiltered} className="px-3 py-1.5 text-sm rounded-md border border-border flex items-center hover:border-primary/50 transition-smooth">
            {allFilteredSelected ? <Square className="w-4 h-4 mr-1.5" /> : <CheckSquare className="w-4 h-4 mr-1.5" />}
            {allFilteredSelected ? "Deselect filtered" : "Select filtered"}
          </button>
        </div>
      </div>

      <ul className="mt-6 space-y-2">
        {filtered.length === 0 ? (
          <li className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No questions match.</li>
        ) : filtered.map((q, i) => {
          const isSelected = selected.has(q.id);
          return (
            <li key={q.id} className={`rounded-xl border p-4 transition-smooth ${isSelected ? "border-primary/60 bg-primary/5" : "border-border bg-card/60 hover:border-primary/40"}`}>
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={isSelected} onChange={() => toggleOne(q.id)} className="mt-1 accent-primary w-4 h-4" aria-label={`Select question ${i + 1}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className={`text-[11px] uppercase tracking-wide px-1.5 py-0.5 rounded border ${TYPE_TONES[q.type] ?? "border-border text-muted-foreground"}`}>
                      {TYPE_LABELS[q.type] ?? q.type}
                    </span>
                    {q.difficulty && <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">{q.difficulty}</span>}
                  </div>
                  <p className="text-sm leading-relaxed line-clamp-2">{q.question}</p>
                </div>
                <button onClick={() => setPreview(q)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 shrink-0">
                  <Eye className="w-3.5 h-3.5" /> Preview
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {selected.size > 0 && (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:left-6 z-30">
          <div className="max-w-5xl mx-auto rounded-xl border border-primary/40 bg-card/95 backdrop-blur-md shadow-glow p-3 flex items-center justify-between gap-3">
            <span className="text-sm"><span className="font-semibold">{selected.size}</span> selected</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setSelected(new Set())} className="px-3 py-1.5 text-sm rounded-md hover:bg-accent/40">Clear</button>
              <button onClick={buildQuiz} className="px-3 py-1.5 text-sm rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-medium flex items-center">
                <Sparkles className="w-4 h-4 mr-1.5" /> Build quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-elegant" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold">{TYPE_LABELS[preview.type] ?? preview.type}</h3>
              <button onClick={() => setPreview(null)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-base mb-4">{preview.question}</p>
            <div className="space-y-2">
              {(preview.options ?? []).map((opt) => {
                const correct = opt.trim().toLowerCase() === preview.correct_answer.trim().toLowerCase();
                return (
                  <div key={opt} className={`px-3 py-2 rounded-md border text-sm ${correct ? "border-success/50 bg-success/10 text-success" : "border-border bg-card/60"}`}>
                    {opt} {correct && <span className="text-xs ml-1">✓ correct</span>}
                  </div>
                );
              })}
              {preview.type === "fill_blank" && (
                <div className="px-3 py-2 rounded-md border border-success/50 bg-success/10 text-success text-sm">Answer: {preview.correct_answer}</div>
              )}
              {preview.explanation && <p className="text-xs text-muted-foreground pt-2 border-t border-border">💡 {preview.explanation}</p>}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function BrowseQuestionsPage() { return <RequireAuth><BrowseView /></RequireAuth>; }

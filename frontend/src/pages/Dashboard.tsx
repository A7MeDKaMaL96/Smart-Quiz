import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { RequireAuth } from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { FileUp, FileText, Loader2, AlertCircle, Trash2, Plus, Trophy, ListChecks } from "lucide-react";

type Bank = { id: string; title: string; status: string; question_count: number; error_message: string | null; created_at: string; };
type Quiz = { id: string; title: string; question_count: number; bank_id: string; created_at: string; };

function Dashboard() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [bestScores, setBestScores] = useState<Record<string, { score: number; total: number }>>({});
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const [{ banks }, { quizzes }, { attempts }] = await Promise.all([
        api.listBanks(), api.listQuizzes(), api.listAttempts(),
      ]);
      setBanks(banks); setQuizzes(quizzes);
      const best: Record<string, { score: number; total: number }> = {};
      for (const a of attempts) {
        const cur = best[a.quiz_id];
        if (!cur || a.score / a.total > cur.score / cur.total) best[a.quiz_id] = { score: a.score, total: a.total };
      }
      setBestScores(best);
    } catch (e: any) { toast.error(e.message); }
  }

  useEffect(() => {
    load();
    const id = setInterval(() => {
      setBanks((curr) => { if (curr.some((b) => b.status === "processing")) load(); return curr; });
    }, 3000);
    return () => clearInterval(id);
  }, []);

  async function handleUpload(file: File) {
    if (file.type !== "application/pdf") { toast.error("Please select a PDF file"); return; }
    if (file.size > 15 * 1024 * 1024) { toast.error("PDF must be under 15 MB"); return; }
    setUploading(true);
    try {
      await api.uploadPdf(file);
      toast.success("PDF uploaded — extracting questions…");
      load();
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function deleteBank(id: string) {
    if (!confirm("Delete this question bank and all its quizzes?")) return;
    try { await api.deleteBank(id); toast.success("Deleted"); load(); }
    catch (e: any) { toast.error(e.message); }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Your dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage question banks, quizzes, and attempts.</p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept="application/pdf" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="px-4 py-2 rounded-md bg-gradient-primary shadow-glow text-primary-foreground text-sm font-medium flex items-center disabled:opacity-50">
            {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileUp className="w-4 h-4 mr-2" />}
            Upload PDF
          </button>
        </div>
      </div>

      <section className="mb-12">
        <h2 className="text-lg font-semibold mb-4">Question banks</h2>
        {banks.length === 0 ? (
          <EmptyState icon={<FileText className="w-6 h-6 text-primary-glow" />} title="No question banks yet"
            text="Upload a PDF question bank to get started." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banks.map((b) => (
              <div key={b.id} className="rounded-xl border border-border bg-gradient-card p-5 hover:border-primary/40 transition-smooth flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <FileText className="w-5 h-5 text-primary-glow shrink-0 mt-0.5" />
                  <button onClick={() => deleteBank(b.id)} className="text-muted-foreground hover:text-destructive transition opacity-60 hover:opacity-100" aria-label="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="font-semibold line-clamp-2 mb-1">{b.title}</h3>
                <p className="text-xs text-muted-foreground mb-4">{new Date(b.created_at).toLocaleDateString()}</p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <StatusBadge bank={b} />
                  {b.status === "ready" && (
                    <div className="flex items-center gap-1">
                      <Link to={`/banks/${b.id}/questions`} className="px-2 py-1 text-xs rounded hover:bg-accent/40 flex items-center transition-smooth">
                        <ListChecks className="w-3.5 h-3.5 mr-1" /> Browse
                      </Link>
                      <Link to={`/banks/${b.id}`} className="px-2 py-1 text-xs rounded border border-border hover:border-primary/50 flex items-center transition-smooth">
                        <Plus className="w-3.5 h-3.5 mr-1" /> New quiz
                      </Link>
                    </div>
                  )}
                </div>
                {b.status === "failed" && b.error_message && (
                  <p className="text-xs text-destructive mt-3 flex gap-1.5 items-start">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {b.error_message}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">Your quizzes</h2>
        {quizzes.length === 0 ? (
          <EmptyState icon={<Trophy className="w-6 h-6 text-primary-glow" />} title="No quizzes yet"
            text="Open a question bank to generate your first quiz." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quizzes.map((q) => {
              const best = bestScores[q.id];
              return (
                <Link key={q.id} to={`/quiz/${q.id}`} className="rounded-xl border border-border bg-gradient-card p-5 hover:border-primary/50 transition-smooth">
                  <h3 className="font-semibold line-clamp-2 mb-2">{q.title}</h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    {q.question_count} questions · {new Date(q.created_at).toLocaleDateString()}
                  </p>
                  {best ? (
                    <div className="flex items-center gap-2 text-xs">
                      <Trophy className="w-3.5 h-3.5 text-warning" />
                      <span className="text-muted-foreground">Best:</span>
                      <span className="font-semibold">{best.score}/{best.total} ({Math.round((best.score / best.total) * 100)}%)</span>
                    </div>
                  ) : <p className="text-xs text-muted-foreground">Not attempted yet</p>}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

function StatusBadge({ bank }: { bank: Bank }) {
  if (bank.status === "processing")
    return <span className="text-xs px-2 py-1 rounded-md bg-secondary text-secondary-foreground flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Extracting…</span>;
  if (bank.status === "failed")
    return <span className="text-xs px-2 py-1 rounded-md bg-destructive/20 text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />Failed</span>;
  return <span className="text-xs px-2 py-1 rounded-md bg-success/20 text-success border border-success/30">{bank.question_count} questions</span>;
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-10 text-center bg-card/30">
      <div className="inline-flex w-12 h-12 rounded-xl bg-primary/15 items-center justify-center mb-3">{icon}</div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">{text}</p>
    </div>
  );
}

export default function DashboardPage() { return <RequireAuth><Dashboard /></RequireAuth>; }

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Brain, Loader2 } from "lucide-react";

export default function AuthPage() {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (user) navigate("/dashboard"); }, [user, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (tab === "signin") { await signIn(email, password); toast.success("Welcome back"); }
      else { await signUp(email, password); toast.success("Account created"); }
      navigate("/dashboard");
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-xl bg-gradient-primary items-center justify-center shadow-glow mb-4">
            <Brain className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Welcome to QuizForge</h1>
          <p className="text-sm text-muted-foreground mt-1">Sign in or create an account</p>
        </div>
        <div className="rounded-xl border border-border bg-gradient-card p-6 shadow-elegant">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted mb-6">
            <button onClick={() => setTab("signin")} className={`py-2 text-sm rounded transition-smooth ${tab === "signin" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Sign in</button>
            <button onClick={() => setTab("signup")} className={`py-2 text-sm rounded transition-smooth ${tab === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Sign up</button>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:border-primary" />
              {tab === "signup" && <p className="text-xs text-muted-foreground">At least 6 characters</p>}
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-2.5 rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-medium flex items-center justify-center disabled:opacity-50">
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {tab === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

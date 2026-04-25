import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Brain, LogOut } from "lucide-react";

export function AppHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onAuthPage = location.pathname === "/auth";

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
            <Brain className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg tracking-tight">QuizForge</span>
        </Link>
        <nav className="flex items-center gap-2">
          {user ? (
            <>
              <Link to="/dashboard" className="px-3 py-2 text-sm rounded-md hover:bg-accent/40 transition-smooth">Dashboard</Link>
              <button
                onClick={() => { signOut(); navigate("/"); }}
                className="px-3 py-2 text-sm rounded-md hover:bg-accent/40 transition-smooth flex items-center gap-1"
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </>
          ) : (
            !onAuthPage && (
              <Link to="/auth" className="px-4 py-2 text-sm rounded-md bg-gradient-primary shadow-glow text-primary-foreground font-medium">
                Sign in
              </Link>
            )
          )}
        </nav>
      </div>
    </header>
  );
}

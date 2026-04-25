import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { FileUp, Sparkles, Target, Timer, Trophy, Brain } from "lucide-react";

const features = [
  { icon: FileUp, title: "ارفع PDF", text: "ارفع بنك أسئلة فيه MCQs، صح/خطأ، أو املأ الفراغ. هنتعامل مع التنسيق المعقّد." },
  { icon: Brain, title: "AI يستخرج الأسئلة", text: "Gemini يقرأ كل سؤال، يحدد نوعه، ويستخرج الإجابة الصحيحة." },
  { icon: Target, title: "اضبط الاختبار", text: "اختر عدد الأسئلة، الأنواع، الوقت، والخلط. ولّد فوراً." },
  { icon: Timer, title: "حلّه أو شاركه", text: "واجهة نظيفة مع توقيت ودرجات فورية وتغذية راجعة." },
  { icon: Trophy, title: "تتبّع تقدّمك", text: "كل محاولة بتتسجل. شوف أحسن درجة ومتوسّطك." },
  { icon: Sparkles, title: "بسيط وأنيق", text: "صُمّم ليحلّ محل Google Forms بحاجة بتحب وقتك." },
];

export default function IndexPage() {
  const { user } = useAuth();
  return (
    <main>
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/50 backdrop-blur text-xs text-muted-foreground mb-6">
          <Sparkles className="w-3 h-3 text-primary-glow" /> AI-powered question extraction
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]">
          Turn PDFs into <span className="text-gradient">smart quizzes</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
          ارفع أي بنك أسئلة PDF، وQuizForge يستخرج الأسئلة ويولّد اختبارات في ثواني.
        </p>
        <div className="mt-10 flex items-center justify-center gap-3">
          <Link to={user ? "/dashboard" : "/auth"} className="px-6 py-3 rounded-md bg-gradient-primary shadow-glow text-base font-semibold text-primary-foreground">
            {user ? "Go to dashboard" : "Get started"}
          </Link>
          <a href="#features" className="px-6 py-3 rounded-md border border-border text-base font-semibold hover:bg-accent/30 transition-smooth">
            How it works
          </a>
        </div>
      </section>
      <section id="features" className="max-w-6xl mx-auto px-4 pb-24">
        <div className="grid md:grid-cols-3 gap-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="group rounded-xl border border-border bg-gradient-card p-6 hover:border-primary/50 transition-smooth">
              <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center mb-4 group-hover:bg-primary/25 transition">
                <Icon className="w-5 h-5 text-primary-glow" />
              </div>
              <h3 className="font-semibold mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        QuizForge · MySQL + Express + React
      </footer>
    </main>
  );
}

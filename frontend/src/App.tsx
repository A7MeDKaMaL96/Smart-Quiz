import { Routes, Route } from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import IndexPage from "./pages/Index";
import AuthPage from "./pages/Auth";
import DashboardPage from "./pages/Dashboard";
import BankPage from "./pages/Bank";
import BrowseQuestionsPage from "./pages/BrowseQuestions";
import QuizPage from "./pages/Quiz";
import NotFoundPage from "./pages/NotFound";

export default function App() {
  return (
    <>
      <AppHeader />
      <Routes>
        <Route path="/" element={<IndexPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/banks/:bankId" element={<BankPage />} />
        <Route path="/banks/:bankId/questions" element={<BrowseQuestionsPage />} />
        <Route path="/quiz/:quizId" element={<QuizPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

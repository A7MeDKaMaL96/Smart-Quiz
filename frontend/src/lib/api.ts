// API client للتواصل مع الـ Express backend
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";
const TOKEN_KEY = "qf_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data as T;
}

export const api = {
  // Auth
  signup: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string } }>("/api/auth/signup", {
      method: "POST", body: JSON.stringify({ email, password }),
    }),
  signin: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string } }>("/api/auth/signin", {
      method: "POST", body: JSON.stringify({ email, password }),
    }),
  me: () => request<{ user: { id: string; email: string } }>("/api/auth/me"),

  // Banks
  listBanks: () => request<{ banks: any[] }>("/api/banks"),
  getBank: (id: string) => request<{ bank: any }>(`/api/banks/${id}`),
  uploadPdf: async (file: File) => {
    const fd = new FormData();
    fd.append("pdf", file);
    fd.append("title", file.name);
    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}/api/banks/upload`, { method: "POST", body: fd, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data as { bank: any };
  },
  deleteBank: (id: string) => request<{ ok: boolean }>(`/api/banks/${id}`, { method: "DELETE" }),

  // Questions
  listQuestions: (bankId: string) =>
    request<{ questions: any[] }>(`/api/questions?bank_id=${encodeURIComponent(bankId)}`),
  getQuestionsByIds: (ids: string[]) =>
    request<{ questions: any[] }>("/api/questions/by-ids", {
      method: "POST", body: JSON.stringify({ ids }),
    }),

  // Quizzes
  listQuizzes: () => request<{ quizzes: any[] }>("/api/quizzes"),
  getQuiz: (id: string) => request<{ quiz: any }>(`/api/quizzes/${id}`),
  createQuiz: (payload: any) => request<{ quiz: any }>("/api/quizzes", {
    method: "POST", body: JSON.stringify(payload),
  }),

  // Attempts
  listAttempts: () => request<{ attempts: any[] }>("/api/attempts"),
  createAttempt: (payload: any) => request<{ attempt: any }>("/api/attempts", {
    method: "POST", body: JSON.stringify(payload),
  }),
};

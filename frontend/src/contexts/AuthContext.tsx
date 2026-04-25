import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, clearToken } from "@/lib/api";

interface User { id: string; email: string; }
interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null, loading: true,
  signIn: async () => {}, signUp: async () => {}, signOut: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    api.me().then(({ user }) => setUser(user))
      .catch(() => { clearToken(); })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider value={{
      user, loading,
      signIn: async (email, password) => {
        const { token, user } = await api.signin(email, password);
        setToken(token); setUser(user);
      },
      signUp: async (email, password) => {
        const { token, user } = await api.signup(email, password);
        setToken(token); setUser(user);
      },
      signOut: () => { clearToken(); setUser(null); },
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

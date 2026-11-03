import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type User = {
  id: number;
  email: string;
  name: string;
  role: 'ADMIN' | 'CLIENT';
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  viewMode: 'ADMIN' | 'CLIENT';
  setViewMode: (mode: 'ADMIN' | 'CLIENT') => void;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'ADMIN' | 'CLIENT'>('CLIENT');

  useEffect(() => {
    localStorage.removeItem('arco_token');
    sessionStorage.removeItem('arco_token');
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (token) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal
      })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          logout();
          return null;
        }
        if (!res.ok) {
          throw new Error('Erro na API');
        }
        return res.json();
      })
      .then(data => {
        if (!controller.signal.aborted && data && data.user) {
          setUser(data.user);
          setViewMode(data.user.role);
        }
      })
      .catch(err => { if (!controller.signal.aborted) console.error('Erro ao buscar usuário:', err); })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    } else {
      setIsLoading(false);
    }
    return () => controller.abort();
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    // Keep the session only in memory: reopening or refreshing requires login.
    setToken(newToken);
    setUser(newUser);
    setViewMode(newUser.role);
  };

  const logout = () => {
    localStorage.removeItem('arco_token');
    setToken(null);
    setUser(null);
    setViewMode('CLIENT');
  };

  return (
    <AuthContext.Provider value={{ user, token, viewMode, setViewMode, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

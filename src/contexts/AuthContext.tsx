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
  const [token, setToken] = useState<string | null>(localStorage.getItem('arco_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'ADMIN' | 'CLIENT'>('CLIENT');

  useEffect(() => {
    let cancelled = false;

    const tryAutoLogin = async () => {
      if (sessionStorage.getItem('arco_manual_logout') === '1') {
        if (!cancelled) setIsLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/auto-login', { method: 'POST' });
        if (!res.ok) throw new Error('Auto-login indisponível');
        const data = await res.json();
        if (!cancelled && data?.token && data?.user) {
          localStorage.setItem('arco_token', data.token);
          setToken(data.token);
          setUser(data.user);
          setViewMode(data.user.role);
        }
      } catch (err) {
        console.error('Erro no acesso direto:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    if (token) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('arco_token');
          if (!cancelled) {
            setToken(null);
            setUser(null);
          }
          await tryAutoLogin();
          return null;
        }
        if (!res.ok) {
          throw new Error('Erro na API');
        }
        return res.json();
      })
      .then(data => {
        if (!cancelled && data && data.user) {
          setUser(data.user);
          setViewMode(data.user.role);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error('Erro ao buscar usuário:', err);
        if (!cancelled) setIsLoading(false);
      });
    } else {
      tryAutoLogin();
    }

    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    sessionStorage.removeItem('arco_manual_logout');
    localStorage.setItem('arco_token', newToken);
    setToken(newToken);
    setUser(newUser);
    setViewMode(newUser.role);
  };

  const logout = () => {
    sessionStorage.setItem('arco_manual_logout', '1');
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

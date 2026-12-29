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
  login: (newToken: string | null | undefined, newUser: User) => void;
  logout: () => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const COOKIE_SESSION_SENTINEL = 'cookie';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'ADMIN' | 'CLIENT'>('CLIENT');

  useEffect(() => {
    let cancelled = false;
    // Purge legacy JWT from localStorage now that sessions use HttpOnly cookies
    localStorage.removeItem('arco_token');

    if (!localStorage.getItem('arco_force_login_v1')) {
      localStorage.setItem('arco_force_login_v1', '1');
      setIsLoading(false);
      return;
    }

    fetch('/api/auth/me', {
      credentials: 'include',
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          if (!cancelled) {
            setToken(null);
            setUser(null);
            setIsLoading(false);
          }
          return null;
        }
        if (!res.ok) {
          throw new Error('Erro na API');
        }
        return res.json();
      })
      .then(data => {
        if (!cancelled && data && data.user) {
          setToken(COOKIE_SESSION_SENTINEL);
          setUser(data.user);
          setViewMode(data.user.role);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error('Erro ao buscar usuário:', err);
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (_newToken: string | null | undefined, newUser: User) => {
    sessionStorage.removeItem('arco_manual_logout');
    localStorage.removeItem('arco_token');
    setToken(COOKIE_SESSION_SENTINEL);
    setUser(newUser);
    setViewMode(newUser.role);
  };

  const logout = () => {
    sessionStorage.setItem('arco_manual_logout', '1');
    localStorage.removeItem('arco_token');
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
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

import { PLATFORM_LOGO, resolvePlatformLogo } from '../utils/branding';
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';

export function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(PLATFORM_LOGO);
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin/users' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    fetch('/api/settings')
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          if (res.status === 503 && data?.error) {
            setError(data.error);
          }
          return;
        }
        if (data) {
          setLogoUrl(resolvePlatformLogo(data.logo_url));
        }
      })
      .catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin ? { email, password } : { name, email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Erro ao processar solicitação');

      login(data.token, data.user);
      navigate(data.user.role === 'ADMIN' ? '/admin/users' : '/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--background)] relative overflow-hidden">
      {/* Theme Toggle Button */}
      <button 
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="absolute top-4 right-4 z-50 p-2 rounded-full bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--muted)] hover:text-[var(--secondary)] transition-all shadow-md"
        aria-label="Alternar tema"
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      {/* Left side: visual banner (Desktop only) */}
      <div className="hidden md:flex md:w-1/2 lg:w-3/5 xl:w-[65%] relative bg-[#040605] items-center justify-center overflow-hidden border-r border-[var(--border)]">
        {/* Subtle dark green ambient radial glow & fine tech grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,197,94,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,197,94,0.045) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_30%,rgba(22,163,74,0.18),transparent_52%),radial-gradient(circle_at_75%_80%,rgba(6,78,59,0.22),transparent_55%)] z-10 pointer-events-none" />
        
        {/* Abstract elegant ambient graphic glowing element in bottom left */}
        <div className="absolute -left-24 -bottom-24 w-96 h-96 rounded-full bg-[#22c55e]/12 blur-[110px] pointer-events-none" />
        
        {/* Hero text overlay */}
        <div className="relative z-20 text-white max-w-lg px-8 text-center md:text-left space-y-6">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase text-[#4ade80] bg-[#22c55e]/12 border border-[#22c55e]/30 shadow-[0_0_16px_rgba(34,197,94,0.2)] mb-3">
              Área de Membros
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Acelere sua evolução digital com a <span className="text-[#22c55e] drop-shadow-[0_0_16px_rgba(34,197,94,0.45)]">Arco Growth</span>
            </h1>
          </motion.div>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-zinc-300 text-base lg:text-lg leading-relaxed font-light"
          >
            Acesse conteúdos exclusivos, gerencie seu progresso nas aulas e tenha todo o apoio necessário para alavancar seus negócios e acelerar seu caminho profissional.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex items-center gap-4 text-sm text-zinc-400 border-t border-white/10 pt-6"
          >
            <div>
              <span className="block text-white font-semibold text-lg">100%</span>
              <span className="text-xs">Foco no Aluno</span>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <span className="block text-white font-semibold text-lg">Exclusivo</span>
              <span className="text-xs">Material de Apoio</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right side: login card */}
      <div className="w-full md:w-1/2 lg:w-2/5 xl:w-[35%] flex items-center justify-center p-4 sm:p-6 md:p-12 pt-16 md:pt-12 z-20">
        <motion.div 
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md bg-[var(--card)] p-6 sm:p-8 rounded-2xl shadow-2xl border border-[var(--border)] flex flex-col"
        >
          <div className="text-center mb-6 sm:mb-8 flex flex-col items-center">
            <div className="flex items-center gap-3 mb-3">
              {logoUrl ? (
                <img 
                  src={logoUrl} 
                  alt="Logo" 
                  loading="eager" 
                  decoding="async" 
                  onError={() => setLogoUrl('')}
                  className="h-9 w-auto object-contain" 
                  referrerPolicy="no-referrer" 
                />
              ) : (
                <div className="w-9 h-9 bg-[var(--secondary)] rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg shadow-[var(--secondary)]/20">
                  AG
                </div>
              )}
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--foreground)]">
                Arco Growth
              </span>
            </div>
            <p className="text-[var(--muted-foreground)] text-sm">
              {isLogin ? 'Acesse sua área de membros' : 'Crie sua conta agora'}
            </p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-5 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs text-center"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5">Nome Completo</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] transition-all duration-300 text-sm"
                  placeholder="Seu nome completo"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-1.5">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] transition-all duration-300 text-sm"
                placeholder="seu@email.com"
                required
              />
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Senha</label>
                {isLogin && <Link to="/forgot-password" className="text-xs text-[#22c55e] hover:underline transition-all">Esqueceu a senha?</Link>}
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] transition-all duration-300 text-sm"
                placeholder="••••••••"
                required
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-[#16a34a] hover:bg-[#18b853] text-white rounded-xl font-medium transition-all duration-300 disabled:opacity-50 shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_28px_rgba(34,197,94,0.45)] text-sm cursor-pointer"
            >
              {loading ? 'Processando...' : (isLogin ? 'Entrar na plataforma' : 'Cadastrar conta')}
            </motion.button>
          </form>

          <div className="mt-8 text-center">
            <button 
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-xs text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors"
            >
              {isLogin ? 'Não tem uma conta? Crie aqui' : 'Já tem uma conta? Faça login'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

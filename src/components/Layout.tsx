import { PLATFORM_LOGO, resolvePlatformLogo } from '../utils/branding';
import { useState, useEffect } from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LogOut, Moon, Sun, LayoutDashboard, BookOpen, Users, PlayCircle, Instagram, MessageCircle, Settings, Menu, X, FolderSymlink, Table } from 'lucide-react';

export function Layout() {
  const { user, logout, viewMode, setViewMode } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(PLATFORM_LOGO);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        setLogoUrl(resolvePlatformLogo(data.logo_url));
      })
      .catch(console.error);
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ==========================================
  // LAYOUT DO CLIENTE (Top Navbar)
  // ==========================================
  if (viewMode === 'CLIENT') {
    return (
      <div className="min-h-screen bg-[var(--background)] bg-atmospheric flex flex-col relative overflow-x-clip">
        <header className="h-16 border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 md:gap-8 min-w-0">
              <button 
                className="md:hidden p-2 -ml-2 text-[var(--foreground)] shrink-0"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Abrir menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              
              <Link to="/dashboard" className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                {logoUrl ? (
                  <img 
                    src={logoUrl} 
                    alt="Logo" 
                    loading="eager" 
                    decoding="async" 
                    referrerPolicy="no-referrer" 
                    onError={() => setLogoUrl('')}
                    className="h-9 w-auto object-contain" 
                  />
                ) : (
                  <div className="w-9 h-9 bg-[var(--secondary)] rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-[var(--secondary)]/20">
                    AG
                  </div>
                )}
                <span className="text-xl font-bold text-[var(--foreground)] hidden sm:block tracking-tight">Arco Growth</span>
              </Link>
              
              <nav className="hidden md:flex items-center gap-6">
                <Link 
                  to="/dashboard" 
                  className={`text-sm font-medium transition-colors hover:text-[var(--secondary)] ${location.pathname === '/dashboard' ? 'text-[var(--secondary)]' : 'text-[var(--muted-foreground)]'}`}
                >
                  Meus Cursos
                </Link>
                <Link 
                  to="/library" 
                  className={`text-sm font-medium transition-colors hover:text-[var(--secondary)] ${location.pathname === '/library' ? 'text-[var(--secondary)]' : 'text-[var(--muted-foreground)]'}`}
                >
                  Biblioteca
                </Link>
                <Link 
                  to="/tracker" 
                  className={`text-sm font-medium transition-colors hover:text-[var(--secondary)] ${location.pathname === '/tracker' ? 'text-[var(--secondary)] font-bold' : 'text-[var(--muted-foreground)]'}`}
                >
                  Controle Comercial
                </Link>
                <a 
                  href="https://www.instagram.com/osamuelgaldino_/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors flex items-center gap-1"
                >
                  <Instagram size={16} />
                  Instagram
                </a>
                {user.role === 'ADMIN' && (
                  <Link 
                    to="/admin"
                    onClick={() => setViewMode('ADMIN')}
                    className="text-sm font-medium text-white bg-[var(--secondary)] px-4 py-2 rounded-md hover:opacity-90 transition-colors flex items-center gap-2 shadow-md shadow-[var(--secondary)]/20 slide-glow relative"
                  >
                    <LayoutDashboard size={16} />
                    Voltar para Admin
                  </Link>
                )}
              </nav>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <button 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-full hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]"
              >
                {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              
              <div className="flex items-center gap-3 pl-2 md:pl-4 border-l border-[var(--border)]">
                <div className="flex flex-col items-end hidden sm:flex">
                  <span className="text-sm font-medium leading-none">{user.name}</span>
                  <span className="text-xs text-[var(--muted-foreground)] mt-1">
                    {user.role === 'ADMIN' ? 'Admin (Modo Aluno)' : 'Aluno'}
                  </span>
                </div>
                <button 
                  onClick={logout}
                  className="p-2 text-[var(--muted-foreground)] hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
                  title="Sair"
                >
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Menu (Client) */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 top-16 bg-[var(--background)] z-40 border-b border-[var(--border)] p-4 pb-24 flex flex-col gap-3 overflow-y-auto">
            <div className="px-3 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{user.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {user.role === 'ADMIN' ? 'Admin (Modo Aluno)' : 'Aluno'}
                </p>
              </div>
            </div>
            <Link 
              to="/dashboard" 
              onClick={() => setIsMobileMenuOpen(false)}
              className={`p-3.5 rounded-xl text-base font-medium transition-colors ${location.pathname === '/dashboard' ? 'bg-[var(--secondary)]/10 text-[var(--secondary)]' : 'bg-[var(--card)] text-[var(--foreground)]'}`}
            >
              Meus Cursos
            </Link>
            <Link 
              to="/library" 
              onClick={() => setIsMobileMenuOpen(false)}
              className={`p-3.5 rounded-xl text-base font-medium transition-colors ${location.pathname === '/library' ? 'bg-[var(--secondary)]/10 text-[var(--secondary)]' : 'bg-[var(--card)] text-[var(--foreground)]'}`}
            >
              Biblioteca
            </Link>
            <Link 
              to="/tracker" 
              onClick={() => setIsMobileMenuOpen(false)}
              className={`p-3.5 rounded-xl text-base font-medium transition-colors ${location.pathname === '/tracker' ? 'bg-[var(--secondary)]/10 text-[var(--secondary)]' : 'bg-[var(--card)] text-[var(--foreground)]'}`}
            >
              Controle Comercial
            </Link>
            <a 
              href="https://www.instagram.com/osamuelgaldino_/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-3.5 rounded-xl bg-[var(--card)] text-base font-medium text-[var(--foreground)] flex items-center gap-2"
            >
              <Instagram size={20} />
              Instagram
            </a>
            {user.role === 'ADMIN' && (
              <Link 
                to="/admin"
                onClick={() => { setViewMode('ADMIN'); setIsMobileMenuOpen(false); }}
                className="p-3.5 rounded-xl bg-[var(--secondary)] text-white text-base font-medium flex items-center justify-center gap-2 shadow-md shadow-[var(--secondary)]/20 slide-glow relative"
              >
                <LayoutDashboard size={20} />
                Voltar para Admin
              </Link>
            )}
          </div>
        )}

        <main className="flex-1 min-w-0 w-full">
          <Outlet />
        </main>

        {/* Botão Flutuante WhatsApp */}
        <a 
          href="https://wa.me/5562981635849?text=Ol%C3%A1%2C%20preciso%20de%20suporte" 
          target="_blank" 
          rel="noopener noreferrer"
          aria-label="Suporte no WhatsApp"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 bg-[var(--secondary)] text-white rounded-full flex items-center justify-center shadow-lg shadow-[var(--secondary)]/40 hover:scale-110 transition-transform duration-300 z-40 slide-glow"
          style={{ boxShadow: '0 0 20px var(--secondary)' }}
        >
          <MessageCircle size={24} className="sm:w-7 sm:h-7" />
        </a>
      </div>
    );
  }

  // ==========================================
  // LAYOUT DO ADMIN (Sidebar)
  // ==========================================
  return (
    <div className="min-h-screen bg-[var(--background)] bg-atmospheric flex relative overflow-x-clip">
      {/* Mobile Header for Admin */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 border-b border-[var(--border)] bg-[var(--card)]/90 backdrop-blur-md z-50 flex items-center justify-between px-4 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button 
            className="p-2 -ml-2 text-[var(--foreground)] shrink-0"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Abrir menu administrativo"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          {logoUrl ? (
            <img 
              src={logoUrl} 
              alt="Logo" 
              loading="eager" 
              decoding="async" 
              referrerPolicy="no-referrer" 
              onError={() => setLogoUrl('')}
              className="h-8 w-auto object-contain shrink-0" 
            />
          ) : (
            <div className="w-8 h-8 bg-[var(--secondary)] rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-lg shadow-[var(--secondary)]/20 shrink-0">
              AG
            </div>
          )}
          <span className="font-bold text-[var(--foreground)] truncate">Admin</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-full hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]"
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button 
            onClick={logout}
            className="p-2 text-[var(--muted-foreground)] hover:text-red-500 hover:bg-red-500/10 rounded-full transition-colors"
            title="Sair"
            aria-label="Sair"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside className={`w-64 max-w-[85vw] border-r border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-xl flex flex-col fixed h-full z-50 transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 flex items-center justify-between lg:justify-start gap-3">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img 
                src={logoUrl} 
                alt="Logo" 
                loading="eager" 
                decoding="async" 
                referrerPolicy="no-referrer" 
                onError={() => setLogoUrl('')}
                className="h-9 w-auto object-contain" 
              />
            ) : (
              <div className="w-9 h-9 bg-[var(--secondary)] rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-[var(--secondary)]/20">
                AG
              </div>
            )}
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--foreground)] leading-none">
                Arco Growth
              </h1>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">Admin Panel</p>
            </div>
          </div>
          <button 
            className="lg:hidden p-2 text-[var(--muted-foreground)]"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4 overflow-y-auto">
          <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname === '/admin' ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <LayoutDashboard size={18} />
            <span className="font-medium text-sm">Dashboard</span>
          </Link>
          <Link to="/admin/courses" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname.includes('/admin/courses') ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <PlayCircle size={18} />
            <span className="font-medium text-sm">Cursos e Aulas</span>
          </Link>
          <Link to="/admin/users" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname.includes('/admin/users') ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <Users size={18} />
            <span className="font-medium text-sm">Alunos e Acessos</span>
          </Link>
          <Link to="/admin/settings" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname.includes('/admin/settings') ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <Settings size={18} />
            <span className="font-medium text-sm">Configurações</span>
          </Link>
          <Link to="/library" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname.includes('/library') ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <FolderSymlink size={18} />
            <span className="font-medium text-sm">Biblioteca de Links</span>
          </Link>
          <Link to="/tracker" onClick={() => setIsMobileMenuOpen(false)} className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-300 relative ${location.pathname.includes('/tracker') ? 'bg-[var(--secondary)] text-white shadow-[0_0_15px_var(--secondary)] slide-glow' : 'hover:bg-[var(--muted)] text-[var(--foreground)]'}`}>
            <Table size={18} />
            <span className="font-medium text-sm">Controle Comercial</span>
          </Link>

          {user.role === 'ADMIN' && (
            <div className="pt-4 mt-4 border-t border-[var(--border)]">
              <Link 
                to="/dashboard"
                onClick={() => { setViewMode('CLIENT'); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors hover:bg-[var(--secondary)] hover:text-white text-[var(--foreground)] border border-[var(--border)] slide-glow relative"
              >
                <BookOpen size={18} />
                <span className="font-medium text-sm">Ver como Aluno</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-[var(--border)] space-y-4">
          <a 
            href="https://www.instagram.com/osamuelgaldino_/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 text-[var(--muted-foreground)] hover:text-[var(--secondary)] hover:bg-[var(--muted)] rounded-md transition-colors"
          >
            <Instagram size={18} />
            <span className="font-medium text-sm">@osamuelgaldino_</span>
          </a>
          
          <div className="flex items-center justify-between px-2 pt-2 border-t border-[var(--border)]">
            <span className="text-sm font-medium truncate">{user.name}</span>
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-full hover:bg-[var(--muted)] transition-colors"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--muted)] hover:bg-red-500/10 hover:text-red-500 rounded-md transition-colors text-sm font-medium"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full lg:ml-64 p-4 sm:p-6 md:p-8 pt-20 lg:pt-8 pb-24 lg:pb-8">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>

      {/* Botão Flutuante WhatsApp */}
      <a 
        href="https://wa.me/5562981635849?text=Ol%C3%A1%2C%20preciso%20de%20suporte" 
        target="_blank" 
        rel="noopener noreferrer"
        aria-label="Suporte no WhatsApp"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 bg-[var(--secondary)] text-white rounded-full flex items-center justify-center shadow-lg shadow-[var(--secondary)]/40 hover:scale-110 transition-transform duration-300 z-40 slide-glow"
        style={{ boxShadow: '0 0 20px var(--secondary)' }}
      >
        <MessageCircle size={24} className="sm:w-7 sm:h-7" />
      </a>
    </div>
  );
}

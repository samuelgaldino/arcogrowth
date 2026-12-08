import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, CheckCircle2 } from 'lucide-react';

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('Token de recuperação inválido ou ausente.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        const data = await res.json();
        setError(data.error || 'Ocorreu um erro ao redefinir a senha.');
      }
    } catch (err) {
      setError('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--background)] p-4">
      <div className="w-full max-w-md bg-[var(--card)] p-6 sm:p-8 rounded-2xl shadow-lg border border-[var(--border)]">
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="w-12 h-12 bg-[var(--secondary)] rounded-xl flex items-center justify-center text-white font-bold text-xl">
            AG
          </div>
        </div>

        {success ? (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center">
                <CheckCircle2 size={32} />
              </div>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Senha redefinida!</h2>
              <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-2">
                Sua senha foi alterada com sucesso. Redirecionando para o login...
              </p>
            </div>
            <Link 
              to="/login" 
              className="block w-full py-3 px-4 bg-[var(--secondary)] text-white rounded-xl font-medium hover:bg-[var(--secondary)]/90 transition-colors"
            >
              Fazer Login Agora
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Criar Nova Senha</h1>
              <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-2">
                Digite sua nova senha de acesso abaixo.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Nova Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" size={20} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] focus:border-transparent transition-all"
                    placeholder="Mínimo 6 caracteres"
                    required
                    disabled={!token}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Confirmar Nova Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" size={20} />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] focus:border-transparent transition-all"
                    placeholder="Repita a nova senha"
                    required
                    disabled={!token}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full mt-6 py-3 px-4 bg-[var(--secondary)] text-white rounded-xl font-medium hover:bg-[var(--secondary)]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Salvando...' : 'Redefinir Senha'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

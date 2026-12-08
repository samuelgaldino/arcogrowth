import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      if (res.ok) {
        setSuccess(true);
      } else {
        setError('Ocorreu um erro ao processar sua solicitação.');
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
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">E-mail enviado!</h2>
              <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-2 break-words">
                Se o e-mail <strong>{email}</strong> estiver cadastrado, você receberá um link para redefinir sua senha em instantes.
              </p>
            </div>
            <Link 
              to="/login" 
              className="block w-full py-3 px-4 bg-[var(--secondary)] text-white rounded-xl font-medium hover:bg-[var(--secondary)]/90 transition-colors"
            >
              Voltar para o Login
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Esqueci minha senha</h1>
              <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-2">
                Digite seu e-mail abaixo e enviaremos um link para você redefinir sua senha.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm text-center">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" size={20} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[var(--background)] border border-[var(--border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] focus:border-transparent transition-all"
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[var(--secondary)] text-white rounded-xl font-medium hover:bg-[var(--secondary)]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Enviando...' : 'Enviar link de recuperação'}
              </button>
            </form>

            <div className="mt-8 text-center">
              <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors">
                <ArrowLeft size={16} />
                Voltar para o Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

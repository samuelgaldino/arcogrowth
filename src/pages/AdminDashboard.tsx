import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Trophy, Users, BookOpen, Activity } from 'lucide-react';

type RankingUser = {
  id: number;
  name: string;
  email: string;
  progress: number;
  completed: number;
  total: number;
};

export function AdminDashboard() {
  const { user, token } = useAuth();
  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [stats, setStats] = useState({ clients: 0, courses: 0 });

  useEffect(() => {
    fetch('/api/admin/ranking', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setRanking(data);
        setStats(prev => ({ ...prev, clients: data.length }));
      })
      .catch(console.error);

    fetch('/api/admin/courses', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setStats(prev => ({ ...prev, courses: data.length }));
      })
      .catch(console.error);
  }, [token]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Painel Administrativo</h1>
        <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-2">
          Bem-vindo de volta, {user?.name}. Aqui você gerencia seus clientes e cursos.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-500/15 text-green-400 rounded-lg shrink-0">
            <Users size={24} />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-xs sm:text-sm text-[var(--muted-foreground)]">Total de Clientes</h3>
            <p className="text-2xl font-bold">{stats.clients}</p>
          </div>
        </div>
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm flex items-center gap-4">
          <div className="p-3 bg-green-500/10 text-green-500 rounded-lg shrink-0">
            <BookOpen size={24} />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-xs sm:text-sm text-[var(--muted-foreground)]">Cursos Ativos</h3>
            <p className="text-2xl font-bold">{stats.courses}</p>
          </div>
        </div>
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 text-purple-500 rounded-lg shrink-0">
            <Activity size={24} />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-xs sm:text-sm text-[var(--muted-foreground)]">Acessos Hoje</h3>
            <p className="text-2xl font-bold">--</p>
          </div>
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[var(--border)] flex items-center gap-3">
          <Trophy className="text-yellow-500 shrink-0" size={22} />
          <h2 className="text-lg sm:text-xl font-semibold">Ranking de Alunos (Evolução)</h2>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-[var(--border)]">
          {ranking.map((student, index) => (
            <div key={student.id} className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                  index === 0 ? 'bg-yellow-500/20 text-yellow-600' :
                  index === 1 ? 'bg-gray-300/20 text-gray-500' :
                  index === 2 ? 'bg-amber-700/20 text-amber-700' :
                  'bg-[var(--muted)] text-[var(--muted-foreground)]'
                }`}>
                  {index + 1}º
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{student.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)] truncate">{student.email}</p>
                </div>
                <span className="text-xs font-medium text-[var(--muted-foreground)] shrink-0">
                  {student.completed}/{student.total} aulas
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-[var(--muted)] rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-[var(--secondary)] h-2 rounded-full" 
                    style={{ width: `${student.progress}%` }}
                  ></div>
                </div>
                <span className="text-xs font-semibold shrink-0">{student.progress}%</span>
              </div>
            </div>
          ))}
          {ranking.length === 0 && (
            <div className="p-8 text-center text-sm text-[var(--muted-foreground)]">
              Nenhum aluno encontrado ou sem progresso registrado.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--muted)]/50 border-b border-[var(--border)]">
                  <th className="p-4 font-medium text-sm text-[var(--muted-foreground)]">Posição</th>
                  <th className="p-4 font-medium text-sm text-[var(--muted-foreground)]">Aluno</th>
                  <th className="p-4 font-medium text-sm text-[var(--muted-foreground)]">Progresso</th>
                  <th className="p-4 font-medium text-sm text-[var(--muted-foreground)]">Aulas Concluídas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {ranking.map((student, index) => (
                  <tr key={student.id} className="hover:bg-[var(--muted)]/30 transition-colors">
                    <td className="p-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                        index === 0 ? 'bg-yellow-500/20 text-yellow-600' :
                        index === 1 ? 'bg-gray-300/20 text-gray-500' :
                        index === 2 ? 'bg-amber-700/20 text-amber-700' :
                        'bg-[var(--muted)] text-[var(--muted-foreground)]'
                      }`}>
                        {index + 1}º
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="font-medium">{student.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">{student.email}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-full max-w-[150px] bg-[var(--muted)] rounded-full h-2 overflow-hidden">
                          <div 
                            className="bg-[var(--secondary)] h-2 rounded-full" 
                            style={{ width: `${student.progress}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium">{student.progress}%</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-[var(--muted-foreground)]">
                      {student.completed} de {student.total}
                    </td>
                  </tr>
                ))}
                {ranking.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-[var(--muted-foreground)]">
                      Nenhum aluno encontrado ou sem progresso registrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

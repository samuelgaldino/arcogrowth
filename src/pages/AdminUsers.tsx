import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Check, X, Trash2, Key, Eye, EyeOff } from 'lucide-react';

type User = { id: number; email: string; name: string; courses: number[]; expires_at: string | null; plain_password?: string | null; };
type Course = { id: number; title: string; };

export function AdminUsers() {
  const { token } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadError, setLoadError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [expiresIn, setExpiresIn] = useState('');

  // Password edit state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const fetchData = async () => {
    if (!token) return;
    setLoadError('');
    try {
      const [usersRes, coursesRes] = await Promise.all([
        fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/courses', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (!usersRes.ok || !coursesRes.ok) {
        const failed = !usersRes.ok ? usersRes : coursesRes;
        throw new Error(failed.status === 401 || failed.status === 403
          ? 'Sua sessão não tem autorização para consultar os dados. Entre novamente com uma conta administradora.'
          : `Falha ao carregar os dados (HTTP ${failed.status}). Os registros não foram apagados.`);
      }
      const [usersData, coursesData] = await Promise.all([usersRes.json(), coursesRes.json()]);
      if (!Array.isArray(usersData) || !Array.isArray(coursesData)) {
        throw new Error('A API retornou um formato inesperado. Os registros não foram apagados.');
      }
      setUsers(usersData);
      setCourses(coursesData);
    } catch (error) {
      console.error('Erro ao carregar alunos e cursos:', error);
      setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar os dados.');
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, email, password, expires_in_months: expiresIn || undefined })
      });
      if (res.ok) {
        setIsAdding(false);
        setName('');
        setEmail('');
        setPassword('');
        setExpiresIn('');
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) { console.error(err); }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingPassword(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: newPassword })
      });
      if (res.ok) {
        setEditingUser(null);
        setNewPassword('');
        alert('Senha de acesso atualizada com sucesso!');
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao atualizar a senha');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao atualizar a senha');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const toggleAccess = async (userId: number, courseId: number) => {
    try {
      await fetch(`/api/admin/users/${userId}/access/${courseId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(); // Refresh to get updated access list
    } catch (err) { console.error(err); }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm('Tem certeza que deseja excluir este aluno?')) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alunos e Acessos</h1>
          <p className="text-[var(--muted-foreground)] mt-1">Gerencie os alunos e libere o acesso aos cursos.</p>
          {loadError && <p role="alert" className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700">{loadError}</p>}
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium hover:bg-[var(--secondary)]/90 transition-colors shadow-md shadow-[var(--secondary)]/20 slide-glow relative self-start md:self-auto"
        >
          <Plus size={20} />
          Novo Aluno
        </button>
      </div>

      {isAdding && (
        <div className="p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Cadastrar Novo Aluno</h2>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome Completo</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)]" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)]" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Senha de Acesso</label>
              <input type="text" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)]" required placeholder="Ex: aluno123" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Prazo de Bloqueio</label>
              <select value={expiresIn} onChange={e => setExpiresIn(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)]">
                <option value="">Acesso Vitalício</option>
                <option value="3">3 Meses</option>
                <option value="6">6 Meses</option>
                <option value="12">12 Meses</option>
              </select>
            </div>
            <div className="md:col-span-4 flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)]">Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium">Cadastrar Aluno</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--muted)]/50 border-b border-[var(--border)]">
              <tr>
                <th className="p-4 font-medium">Aluno</th>
                <th className="p-4 font-medium">E-mail</th>
                <th className="p-4 font-medium">Senha</th>
                <th className="p-4 font-medium">Vencimento</th>
                <th className="p-4 font-medium">Acessos Liberados</th>
                <th className="p-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-[var(--muted)]/30 transition-colors">
                  <td className="p-4 font-medium">{user.name}</td>
                  <td className="p-4 text-[var(--muted-foreground)]">{user.email}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="bg-[var(--background)] px-2.5 py-1 rounded-md border border-[var(--border)] min-w-[100px] text-center select-all text-[var(--foreground)]">
                        {visiblePasswords[user.id] ? (user.plain_password || 'Criptof.') : '••••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setVisiblePasswords(prev => ({ ...prev, [user.id]: !prev[user.id] }));
                        }}
                        className="text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors p-2 rounded hover:bg-[var(--muted)]/80 flex items-center justify-center cursor-pointer"
                        title={visiblePasswords[user.id] ? "Ocultar senha" : "Mostrar senha"}
                      >
                        {visiblePasswords[user.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </td>
                  <td className="p-4 text-[var(--muted-foreground)]">
                    {user.expires_at ? new Date(user.expires_at).toLocaleDateString('pt-BR') : 'Vitalício'}
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col gap-2">
                      {courses.map(course => {
                        const hasAccess = user.courses.includes(course.id);
                        return (
                          <button
                            key={course.id}
                            onClick={() => toggleAccess(user.id, course.id)}
                            className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border transition-colors w-fit ${
                              hasAccess 
                                ? 'bg-green-500/10 border-green-500/20 text-green-600 hover:bg-red-500/10 hover:border-red-500/20 hover:text-red-600' 
                                : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--secondary)] hover:text-[var(--secondary)]'
                            }`}
                            title={hasAccess ? "Clique para remover acesso" : "Clique para liberar acesso"}
                          >
                            {hasAccess ? <Check size={14} /> : <X size={14} />}
                            {course.title}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-4 text-right col-actions">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => {
                          setEditingUser(user);
                          setNewPassword('');
                          setShowNewPassword(false);
                        }}
                        className="p-2 text-[var(--secondary)] hover:bg-[var(--secondary)]/10 rounded-md transition-colors"
                        title="Alterar senha"
                      >
                        <Key size={18} />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                        title="Excluir aluno"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[var(--muted-foreground)]">
                    Nenhum aluno cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setEditingUser(null)} 
              className="absolute top-4 right-4 text-[var(--muted-foreground)] hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            
            <h3 className="text-xl font-semibold mb-2 text-[var(--foreground)]">Alterar Senha de Acesso</h3>
            <p className="text-sm text-[var(--muted-foreground)] mb-6">
              Defina a nova senha para o aluno <strong className="text-[var(--foreground)] font-semibold">{editingUser.name}</strong> ({editingUser.email}).
            </p>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">Nova Senha</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-4 pr-10 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--secondary)]/50 focus:border-[var(--secondary)] transition-all font-mono"
                    placeholder="Nova senha de acesso"
                    required
                    minLength={4}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-white transition-colors focus:outline-none"
                    title={showNewPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-1.5">
                  A senha precisa ter pelo menos 4 caracteres.
                </p>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 border border-[var(--border)] rounded-md font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword || newPassword.trim().length < 4}
                  className="px-4 py-2 bg-[var(--secondary)] hover:bg-[var(--secondary)]/90 text-white rounded-md font-medium disabled:opacity-50 transition-all flex items-center gap-2 shadow-md shadow-[var(--secondary)]/10"
                >
                  {isSavingPassword ? 'Salvando...' : 'Salvar Senha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

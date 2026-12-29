import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Check, X, Trash2, Pencil, Eye, EyeOff, ChevronDown, BookOpen, Search, AlertCircle, CheckCircle2 } from 'lucide-react';

type User = { id: number; email: string; name: string; courses: number[]; expires_at: string | null; plain_password?: string | null; };
type Course = { id: number; title: string; };

function CourseAccessMultiSelect({
  user,
  courses,
  onToggleCourse,
  onSetAllCourses,
}: {
  user: User;
  courses: Course[];
  onToggleCourse: (userId: number, courseId: number) => Promise<void>;
  onSetAllCourses: (userId: number, courseIds: number[], grant: boolean) => Promise<void>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingCourseIds, setPendingCourseIds] = useState<number[]>([]);
  const [dropdownStyle, setDropdownStyle] = useState<{ top?: number; bottom?: number; left: number; width: number }>({ left: 0, width: 280 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedCourses = courses.filter(c => user.courses.includes(c.id));
  const filteredCourses = courses.filter(c =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 280), Math.max(220, window.innerWidth - 32));
    const spaceBelow = window.innerHeight - rect.bottom;
    const estimatedHeight = Math.min(courses.length * 44 + 110, 320);

    const left = Math.min(rect.left, window.innerWidth - width - 16);
    if (spaceBelow < estimatedHeight && rect.top > estimatedHeight) {
      setDropdownStyle({
        bottom: window.innerHeight - rect.top + 6,
        left: Math.max(16, left),
        width,
      });
    } else {
      setDropdownStyle({
        top: rect.bottom + 6,
        left: Math.max(16, left),
        width,
      });
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current && !triggerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [isOpen, courses.length]);

  const handleToggle = async (courseId: number) => {
    if (pendingCourseIds.includes(courseId)) return;
    setPendingCourseIds(prev => [...prev, courseId]);
    try {
      await onToggleCourse(user.id, courseId);
    } finally {
      setPendingCourseIds(prev => prev.filter(id => id !== courseId));
    }
  };

  const allSelected = courses.length > 0 && selectedCourses.length === courses.length;

  const getSummaryLabel = () => {
    if (courses.length === 0) return 'Nenhum curso cadastrado';
    if (selectedCourses.length === 0) return 'Selecionar cursos...';
    if (selectedCourses.length === 1) return selectedCourses[0].title;
    return `${selectedCourses[0].title} +${selectedCourses.length - 1}`;
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!isOpen) {
            setSearchTerm('');
            updatePosition();
          }
          setIsOpen(prev => !prev);
        }}
        className={`w-full md:min-w-[230px] md:max-w-[280px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer ${
          isOpen
            ? 'border-[var(--secondary)] ring-2 ring-[var(--secondary)]/20 bg-[var(--background)]'
            : 'border-[var(--border)] bg-[var(--background)] hover:border-[var(--secondary)]/60'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen size={14} className={selectedCourses.length > 0 ? 'text-[var(--secondary)] shrink-0' : 'text-[var(--muted-foreground)] shrink-0'} />
          <span className={`truncate ${selectedCourses.length > 0 ? 'text-[var(--foreground)] font-medium' : 'text-[var(--muted-foreground)]'}`}>
            {getSummaryLabel()}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {selectedCourses.length > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[var(--secondary)]/15 text-[var(--secondary)]">
              {selectedCourses.length}/{courses.length}
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-[var(--muted-foreground)] transition-transform duration-200 ${isOpen ? 'rotate-180 text-[var(--secondary)]' : ''}`}
          />
        </div>
      </button>

      {isOpen && (
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: dropdownStyle.top,
            bottom: dropdownStyle.bottom,
            left: dropdownStyle.left,
            width: dropdownStyle.width,
          }}
          className="z-[70] bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-2.5 border-b border-[var(--border)] bg-[var(--muted)]/40 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--foreground)]">
              Liberar Cursos
            </span>
            <span className="text-[11px] text-[var(--muted-foreground)]">
              {selectedCourses.length} de {courses.length} liberado(s)
            </span>
          </div>

          {courses.length > 4 && (
            <div className="p-2 border-b border-[var(--border)]">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar curso..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:border-[var(--secondary)]"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto py-1 divide-y divide-[var(--border)]/40">
            {filteredCourses.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[var(--muted-foreground)]">
                Nenhum curso encontrado.
              </div>
            ) : (
              filteredCourses.map(course => {
                const hasAccess = user.courses.includes(course.id);
                const isPending = pendingCourseIds.includes(course.id);
                return (
                  <button
                    key={course.id}
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggle(course.id)}
                    className={`w-full px-3 py-2.5 flex items-center gap-3 text-left text-xs transition-colors cursor-pointer ${
                      hasAccess
                        ? 'bg-[var(--secondary)]/5 hover:bg-[var(--secondary)]/10'
                        : 'hover:bg-[var(--muted)]/60'
                    } ${isPending ? 'opacity-60' : ''}`}
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        hasAccess
                          ? 'bg-[var(--secondary)] border-[var(--secondary)] text-white'
                          : 'border-[var(--border)] bg-[var(--background)]'
                      }`}
                    >
                      {hasAccess && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span className={`flex-1 truncate ${hasAccess ? 'font-medium text-[var(--foreground)]' : 'text-[var(--muted-foreground)]'}`}>
                      {course.title}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {courses.length > 1 && (
            <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--muted)]/20 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetIds = allSelected
                    ? user.courses
                    : courses.filter(c => !user.courses.includes(c.id)).map(c => c.id);
                  onSetAllCourses(user.id, targetIds, !allSelected);
                }}
                className="text-[11px] font-medium text-[var(--secondary)] hover:underline cursor-pointer"
              >
                {allSelected ? 'Remover todos' : 'Liberar todos'}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[11px] font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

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

  // Client edit state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);
  const [editError, setEditError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setEditName(user.name || '');
    setEditEmail(user.email || '');
    setEditPassword('');
    setShowEditPassword(false);
    setConfirmDeleteInModal(false);
    setEditError('');
  };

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
    if (token) {
      fetchData();
    }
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
        showFeedback('success', 'Aluno cadastrado com sucesso!');
      } else {
        const data = await res.json();
        showFeedback('error', data.error || 'Erro ao cadastrar aluno.');
      }
    } catch (err) {
      console.error(err);
      showFeedback('error', 'Erro de conexão ao cadastrar aluno.');
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const cleanName = editName.trim();
    const cleanEmail = editEmail.trim();
    const cleanPassword = editPassword.trim();

    if (!cleanName) {
      setEditError('O nome completo é obrigatório.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setEditError('Informe um e-mail válido.');
      return;
    }
    if (cleanPassword && cleanPassword.length < 4) {
      setEditError('A nova senha precisa ter pelo menos 4 caracteres.');
      return;
    }

    setEditError('');
    setIsSavingUser(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword || undefined,
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev =>
          prev.map(u =>
            u.id === editingUser.id
              ? {
                  ...u,
                  name: data.user?.name ?? cleanName,
                  email: data.user?.email ?? cleanEmail,
                  plain_password: data.user?.plain_password ?? (cleanPassword || u.plain_password),
                }
              : u
          )
        );
        setEditingUser(null);
        setEditPassword('');
        showFeedback('success', 'Cadastro do cliente atualizado com sucesso!');
        fetchData();
      } else {
        setEditError(data.error || 'Erro ao atualizar cadastro.');
      }
    } catch (err) {
      console.error(err);
      setEditError('Erro de conexão ao atualizar o cadastro.');
    } finally {
      setIsSavingUser(false);
    }
  };

  const toggleAccess = async (userId: number, courseId: number) => {
    // Optimistic UI update
    setUsers(prev =>
      prev.map(u => {
        if (u.id !== userId) return u;
        const hasAccess = u.courses.includes(courseId);
        return {
          ...u,
          courses: hasAccess
            ? u.courses.filter(id => id !== courseId)
            : [...u.courses, courseId],
        };
      })
    );

    try {
      const res = await fetch(`/api/admin/users/${userId}/access/${courseId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
      fetchData();
    }
  };

  const handleSetAllCourses = async (userId: number, courseIdsToToggle: number[], grant: boolean) => {
    if (courseIdsToToggle.length === 0) return;

    setUsers(prev =>
      prev.map(u => {
        if (u.id !== userId) return u;
        return {
          ...u,
          courses: grant ? courses.map(c => c.id) : [],
        };
      })
    );

    try {
      await Promise.all(
        courseIdsToToggle.map(courseId =>
          fetch(`/api/admin/users/${userId}/access/${courseId}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
          })
        )
      );
    } catch (err) {
      console.error(err);
      fetchData();
    }
  };

  const handleDeleteUser = async (userId: number) => {
    setIsDeletingUser(true);
    setEditError('');
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id !== userId));
        setEditingUser(null);
        setConfirmDeleteInModal(false);
        showFeedback('success', 'Cadastro excluído com sucesso!');
        fetchData();
      } else {
        const data = await res.json();
        setEditError(data.error || 'Erro ao excluir cadastro.');
      }
    } catch (err) {
      console.error(err);
      setEditError('Erro de conexão ao excluir cadastro.');
    } finally {
      setIsDeletingUser(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-green-500/10 border-green-500/30 text-green-500'
              : 'bg-red-500/10 border-red-500/30 text-red-500'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Alunos e Acessos</h1>
          <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-1">Gerencie os alunos e libere o acesso aos cursos.</p>
          {loadError && (
            <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-300">
              <span>{loadError}</span>
              <button type="button" onClick={fetchData} className="font-semibold underline cursor-pointer">
                Tentar novamente
              </button>
            </div>
          )}
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-[var(--secondary)] text-white rounded-md font-medium hover:bg-[var(--secondary)]/90 transition-colors shadow-md shadow-[var(--secondary)]/20 slide-glow relative w-full sm:w-auto cursor-pointer"
        >
          <Plus size={20} />
          Novo Aluno
        </button>
      </div>

      {isAdding && (
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm">
          <h2 className="text-lg sm:text-xl font-semibold mb-4">Cadastrar Novo Aluno</h2>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nome Completo</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Senha de Acesso</label>
              <input type="text" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required placeholder="Ex: aluno123" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Prazo de Bloqueio</label>
              <select value={expiresIn} onChange={e => setExpiresIn(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm">
                <option value="">Acesso Vitalício</option>
                <option value="3">3 Meses</option>
                <option value="6">6 Meses</option>
                <option value="12">12 Meses</option>
              </select>
            </div>
            <div className="sm:col-span-2 md:col-span-4 flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
              <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm">Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium text-sm">Cadastrar Aluno</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
        {/* Mobile Cards View */}
        <div className="md:hidden divide-y divide-[var(--border)]">
          {users.map(user => (
            <div key={user.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-base truncate">{user.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)] truncate">{user.email}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(user)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--secondary)] bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 border border-[var(--secondary)]/25 rounded-lg transition-colors cursor-pointer"
                    title="Editar cadastro"
                  >
                    <Pencil size={14} />
                    <span>Editar</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="bg-[var(--background)] px-2.5 py-1 rounded-md border border-[var(--border)] min-w-[92px] text-center select-all text-[var(--foreground)]">
                    {visiblePasswords[user.id] ? (user.plain_password || 'Criptof.') : '••••••••'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setVisiblePasswords(prev => ({ ...prev, [user.id]: !prev[user.id] }));
                    }}
                    className="text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors p-1.5 rounded hover:bg-[var(--muted)]/80 flex items-center justify-center cursor-pointer"
                    title={visiblePasswords[user.id] ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {visiblePasswords[user.id] ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <span className="px-2 py-1 rounded-md bg-[var(--muted)] text-[var(--muted-foreground)] font-medium">
                  {user.expires_at ? `Vence: ${new Date(user.expires_at).toLocaleDateString('pt-BR')}` : 'Vitalício'}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-[var(--muted-foreground)] block">Acessos Liberados</span>
                <CourseAccessMultiSelect
                  user={user}
                  courses={courses}
                  onToggleCourse={toggleAccess}
                  onSetAllCourses={handleSetAllCourses}
                />
              </div>
            </div>
          ))}
          {users.length === 0 && (
            <div className="p-8 text-center text-sm text-[var(--muted-foreground)]">
              Nenhum aluno cadastrado.
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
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
                    <CourseAccessMultiSelect
                      user={user}
                      courses={courses}
                      onToggleCourse={toggleAccess}
                      onSetAllCourses={handleSetAllCourses}
                    />
                  </td>
                  <td className="p-4 text-right col-actions">
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => openEditModal(user)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--secondary)] bg-[var(--secondary)]/10 hover:bg-[var(--secondary)]/20 border border-[var(--secondary)]/25 rounded-lg transition-colors cursor-pointer"
                        title="Editar cadastro"
                      >
                        <Pencil size={14} />
                        <span>Editar</span>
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-2xl w-full max-w-md p-5 sm:p-6 my-4 relative animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="absolute top-4 right-4 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
              aria-label="Fechar modal"
            >
              <X size={20} />
            </button>
            
            <h3 className="text-lg sm:text-xl font-semibold mb-1 text-[var(--foreground)] pr-6">
              Editar Cadastro do Cliente
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mb-5 break-words">
              Atualize os dados de acesso de <strong className="text-[var(--foreground)] font-semibold">{editingUser.name}</strong> ou exclua o cadastro.
            </p>

            {editError && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-red-500 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                  Nome Completo
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--secondary)]/40 focus:border-[var(--secondary)] transition-all text-sm"
                  placeholder="Nome completo do cliente"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                  E-mail
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--secondary)]/40 focus:border-[var(--secondary)] transition-all text-sm"
                  placeholder="cliente@email.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                  Nova Senha de Acesso
                </label>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] outline-none focus:ring-2 focus:ring-[var(--secondary)]/40 focus:border-[var(--secondary)] transition-all font-mono text-sm"
                    placeholder="Deixe vazio para manter a senha atual"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors focus:outline-none cursor-pointer"
                    title={showEditPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showEditPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-1.5">
                  Preencha apenas se quiser alterar a senha (mínimo de 4 caracteres).
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 border border-[var(--border)] rounded-md font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)]/50 transition-colors text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser || isDeletingUser}
                  className="px-4 py-2 bg-[var(--secondary)] hover:bg-[var(--secondary)]/90 text-white rounded-md font-medium disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-[var(--secondary)]/20 text-sm cursor-pointer"
                >
                  {isSavingUser ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>

            <div className="mt-5 pt-4 border-t border-[var(--border)]">
              {!confirmDeleteInModal ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteInModal(true)}
                  disabled={isSavingUser || isDeletingUser}
                  className="w-full py-2.5 px-4 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-xs sm:text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  <span>Excluir Cadastro do Cliente</span>
                </button>
              ) : (
                <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 space-y-2.5">
                  <p className="text-xs text-red-500 font-medium text-center">
                    Tem certeza? Todos os dados e acessos deste cliente serão removidos permanentemente.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteInModal(false)}
                      disabled={isDeletingUser}
                      className="flex-1 py-2 px-3 rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-xs font-medium hover:bg-[var(--muted)] transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(editingUser.id)}
                      disabled={isDeletingUser}
                      className="flex-1 py-2 px-3 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isDeletingUser ? 'Excluindo...' : 'Confirmar Exclusão'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

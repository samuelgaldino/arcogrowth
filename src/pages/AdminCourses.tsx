import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Trash2, Image as ImageIcon, Upload, X, Eye, FolderOpen } from 'lucide-react';
import { OptimizedImage } from '../components/OptimizedImage';
import { getOptimizedImageUrl, handleImageFallback, FALLBACK_COURSE_URL } from '../utils/imageOptimizer';

type Course = {
  id: number;
  title: string;
  description: string;
  image_url: string;
};

export function AdminCourses() {
  const { token } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadError, setLoadError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  
  // Form state (creation)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state (editing existing)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchCourses();
  }, [token]);

  const fetchCourses = async () => {
    if (!token) return;
    setLoadError('');
    try {
      const res = await fetch('/api/admin/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error(res.status === 401 || res.status === 403
          ? 'Sua sessão não tem autorização para consultar os cursos. Entre novamente com uma conta administradora.'
          : `Falha ao carregar os cursos (HTTP ${res.status}). Os registros não foram apagados.`);
      }
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('A API retornou um formato inesperado. Os cursos não foram apagados.');
      setCourses(data);
    } catch (error) {
      console.error('Erro ao carregar cursos:', error);
      setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar os cursos.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
      }
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
      }
      setEditFile(selectedFile);
      setEditPreview(URL.createObjectURL(selectedFile));
    }
  };

  const startEditing = (course: Course) => {
    setEditingCourse(course);
    setEditTitle(course.title);
    setEditDescription(course.description || '');
    setEditImageUrl(course.image_url || '');
    setEditFile(null);
    setEditPreview(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    setIsUpdating(true);
    try {
      let finalImageUrl = editImageUrl;

      if (editFile) {
        const formData = new FormData();
        formData.append('image', editFile);
        const uploadRes = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok) {
          finalImageUrl = uploadData.url;
        } else {
          alert('Erro ao enviar imagem: ' + uploadData.error);
          setIsUpdating(false);
          return;
        }
      }

      const res = await fetch(`/api/admin/courses/${editingCourse.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ title: editTitle, description: editDescription, image_url: finalImageUrl })
      });
      if (res.ok) {
        setEditingCourse(null);
        setEditFile(null);
        setEditPreview(null);
        fetchCourses();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao atualizar curso');
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao atualizar curso');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      let finalImageUrl = imageUrl;

      if (file) {
        const formData = new FormData();
        formData.append('image', file);
        const uploadRes = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok) {
          finalImageUrl = uploadData.url;
        } else {
          alert('Erro ao enviar imagem: ' + uploadData.error);
          setUploading(false);
          return;
        }
      }

      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ title, description, image_url: finalImageUrl })
      });
      if (res.ok) {
        setIsAdding(false);
        setTitle('');
        setDescription('');
        setImageUrl('');
        setFile(null);
        setPreview(null);
        fetchCourses();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteCourse = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este curso e todo o seu conteúdo? Esta ação não pode ser desfeita.')) return;
    try {
      const res = await fetch(`/api/admin/courses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchCourses();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao excluir curso');
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao excluir curso');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Cursos e Aulas</h1>
          <p className="text-sm sm:text-base text-[var(--muted-foreground)] mt-1">Gerencie os cursos disponíveis na plataforma.</p>
          {loadError && <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-300"><span>{loadError}</span><button type="button" onClick={fetchCourses} className="font-semibold underline cursor-pointer">Tentar novamente</button></div>}
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-[var(--secondary)] text-white rounded-md font-medium hover:bg-[var(--secondary)]/90 transition-colors shadow-md shadow-[var(--secondary)]/20 slide-glow relative w-full sm:w-auto"
        >
          <Plus size={20} />
          Novo Curso
        </button>
      </div>

      {isAdding && (
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm">
          <h2 className="text-lg sm:text-xl font-semibold mb-4">Cadastrar Novo Curso</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Título do Curso</label>
              <input 
                type="text" 
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descrição</label>
              <textarea 
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] h-24 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Imagem de Capa</label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative w-36 h-24 sm:w-32 sm:h-20 rounded-lg overflow-hidden border-2 border-dashed border-[var(--border)] bg-[var(--muted)] flex items-center justify-center group shrink-0">
                  {(preview || imageUrl) ? (
                    <img 
                      src={preview || imageUrl} 
                      alt="Preview" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="text-[var(--muted-foreground)]" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <label className="cursor-pointer text-white p-2 rounded-full hover:bg-white/20 transition-colors">
                      <Upload size={16} />
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                  </div>
                </div>
                <div className="flex-1 w-full space-y-2">
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Faça o upload de uma imagem (JPG, PNG) de até 5MB ou cole a URL abaixo.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <label className="cursor-pointer px-3 py-2 sm:py-1.5 bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold rounded-md hover:bg-[var(--border)] transition-colors flex items-center justify-center gap-1.5 shrink-0">
                      <Upload size={14} />
                      Fazer Upload
                      <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    </label>
                    <input 
                      type="url" 
                      value={imageUrl}
                      onChange={e => { setImageUrl(e.target.value); setFile(null); setPreview(null); }}
                      className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm"
                      placeholder="Ou cole a URL da imagem aqui"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-4">
              <button 
                type="button" 
                onClick={() => { setIsAdding(false); setFile(null); setPreview(null); }}
                className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm"
                disabled={uploading}
              >
                Cancelar
              </button>
              <button 
                type="submit"
                disabled={uploading}
                className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium disabled:opacity-50 text-sm"
              >
                {uploading ? 'Salvando...' : 'Salvar Curso'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map(course => (
          <div key={course.id} className="bg-[var(--card)] rounded-xl overflow-hidden border border-[var(--border)] shadow-sm flex flex-col group/card hover:shadow-md transition-all">
            <div className="aspect-video bg-[var(--muted)] relative overflow-hidden">
              {course.image_url ? (
                <OptimizedImage 
                  src={course.image_url} 
                  alt={course.title} 
                  targetWidth={500}
                  quality={75}
                  fallbackSrc={FALLBACK_COURSE_URL}
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover transition-transform duration-300 group-hover/card:scale-105" 
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--muted-foreground)]">
                  <ImageIcon size={32} />
                </div>
              )}
              {/* Direct "Change Cover" overlay on hover */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/card:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2">
                <button 
                  onClick={() => startEditing(course)}
                  className="px-3 py-1.5 bg-[var(--secondary)] text-white text-xs font-semibold rounded-md hover:bg-[var(--secondary)]/90 transition-colors flex items-center gap-1 shadow-lg"
                >
                  <Upload size={14} />
                  Alterar Capa
                </button>
                <Link 
                  to={`/admin/courses/${course.id}`} 
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-md transition-colors flex items-center gap-1 border border-white/20"
                >
                  <Eye size={14} />
                  Ver Detalhes
                </Link>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h3 className="font-bold text-lg mb-2 line-clamp-1 group-hover/card:text-[var(--secondary)] transition-colors">{course.title}</h3>
              <p className="text-sm text-[var(--muted-foreground)] line-clamp-2 flex-1">{course.description || "Sem descrição disponível."}</p>
              
              <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium px-2.5 py-0.5 bg-[var(--muted)] text-[var(--foreground)] rounded-full flex items-center gap-1">
                    <FolderOpen size={12} className="text-[var(--secondary)]" />
                    Gerenciador ativo
                  </span>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => startEditing(course)}
                      className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--secondary)] rounded-md hover:bg-[var(--muted)] transition-colors"
                      title="Editar Informações / Capa"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-1.5 text-[var(--muted-foreground)] hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors"
                      title="Excluir Curso"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                <Link 
                  to={`/admin/courses/${course.id}`} 
                  className="w-full text-center px-4 py-2 bg-[var(--muted)] hover:bg-[var(--border)] text-[var(--foreground)] text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5"
                >
                  <FolderOpen size={16} />
                  Gerenciar Módulos e Aulas
                </Link>
              </div>
            </div>
          </div>
        ))}
        {courses.length === 0 && !isAdding && (
          <div className="col-span-full p-12 text-center border border-dashed border-[var(--border)] rounded-xl">
            <p className="text-[var(--muted-foreground)]">Nenhum curso cadastrado ainda.</p>
          </div>
        )}
      </div>

      {/* Modern Modal for Editing Course Details and Cover Image */}
      {editingCourse && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] max-w-lg w-full p-5 sm:p-6 shadow-2xl relative my-4 sm:my-8 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <button 
              onClick={() => { setEditingCourse(null); setEditFile(null); setEditPreview(null); }}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              title="Fechar"
            >
              <X size={20} />
            </button>
            
            <h2 className="text-lg sm:text-xl font-bold mb-1 pr-8">Editar Curso</h2>
            <p className="text-xs text-[var(--muted-foreground)] mb-5 sm:mb-6">
              Altere o título, descrição ou a imagem de capa deste curso.
            </p>
            
            <form onSubmit={handleUpdate} className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Título do Curso</label>
                <input 
                  type="text" 
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]/50 transition-all"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold mb-1.5">Descrição</label>
                <textarea 
                  value={editDescription}
                  onChange={e => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] h-28 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]/50 transition-all resize-none"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold mb-1.5">Imagem de Capa (Atual ou Nova)</label>
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-[var(--muted)]/30 p-3.5 sm:p-4 rounded-lg border border-[var(--border)]">
                  <div className="relative w-36 h-24 rounded-lg overflow-hidden border-2 border-dashed border-[var(--border)] bg-[var(--muted)] flex items-center justify-center group shrink-0">
                    {(editPreview || editImageUrl) ? (
                      <img 
                        src={editPreview || editImageUrl} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="text-[var(--muted-foreground)]" size={24} />
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <label className="cursor-pointer text-white p-2 rounded-full hover:bg-white/20 transition-colors">
                        <Upload size={18} />
                        <input type="file" accept="image/*" className="hidden" onChange={handleEditFileChange} />
                      </label>
                    </div>
                  </div>
                  
                  <div className="flex-1 w-full space-y-2">
                    <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                      Faça upload de uma nova imagem (JPG, PNG) de até 5MB ou cole uma URL abaixo:
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <label className="cursor-pointer px-3 py-2 sm:py-1.5 bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold rounded-md hover:bg-[var(--border)] transition-colors flex items-center justify-center gap-1.5 shrink-0">
                        <Upload size={14} />
                        Upload
                        <input type="file" accept="image/*" className="hidden" onChange={handleEditFileChange} />
                      </label>
                      <input 
                        type="url" 
                        value={editImageUrl}
                        onChange={e => { setEditImageUrl(e.target.value); setEditFile(null); setEditPreview(null); }}
                        className="w-full px-3 py-2 sm:py-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--secondary)]"
                        placeholder="https://exemplo.com/imagem.jpg"
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-3 border-t border-[var(--border)]">
                <button 
                  type="button" 
                  onClick={() => { setEditingCourse(null); setEditFile(null); setEditPreview(null); }}
                  className="px-4 py-2 border border-[var(--border)] rounded-md text-sm font-semibold hover:bg-[var(--muted)] transition-colors"
                  disabled={isUpdating}
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md text-sm font-semibold disabled:opacity-50 hover:bg-[var(--secondary)]/90 transition-colors shadow-md shadow-[var(--secondary)]/20"
                >
                  {isUpdating ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

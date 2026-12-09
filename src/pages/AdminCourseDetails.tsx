import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ChevronLeft, Plus, Video, FileText, Upload, Edit2, Check, X, ArrowUp, ArrowDown, Trash2, Image as ImageIcon, GripVertical } from 'lucide-react';
import { OptimizedImage } from '../components/OptimizedImage';
import { getOptimizedImageUrl, handleImageFallback, FALLBACK_COURSE_URL } from '../utils/imageOptimizer';

type Lesson = { id: number; title: string; video_url: string; content: string; file_url?: string; duration?: number; };
type Module = { id: number; title: string; lessons: Lesson[]; image_url?: string; };
type CourseDetail = { id: number; title: string; description: string; modules: Module[]; };

export function AdminCourseDetails() {
  const { id } = useParams();
  const { token } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  
  // States for adding Module
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleImageUrl, setModuleImageUrl] = useState('');
  const [moduleFile, setModuleFile] = useState<File | null>(null);
  const [modulePreview, setModulePreview] = useState<string | null>(null);
  const [uploadingModuleImage, setUploadingModuleImage] = useState(false);

  // States for editing Module
  const [editingModuleId, setEditingModuleId] = useState<number | null>(null);
  const [editingModuleTitle, setEditingModuleTitle] = useState('');
  const [editingModuleImageUrl, setEditingModuleImageUrl] = useState('');
  const [editingModuleFile, setEditingModuleFile] = useState<File | null>(null);
  const [editingModulePreview, setEditingModulePreview] = useState<string | null>(null);
  const [isSavingModuleImage, setIsSavingModuleImage] = useState(false);

  // States for adding/editing Lesson
  const [addingLessonTo, setAddingLessonTo] = useState<number | null>(null);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideo, setLessonVideo] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonFileUrl, setLessonFileUrl] = useState('');
  const [lessonFile, setLessonFile] = useState<File | null>(null);
  const [lessonDuration, setLessonDuration] = useState('15');
  const [uploadingFile, setUploadingFile] = useState(false);

  // States for editing Course
  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [editCourseTitle, setEditCourseTitle] = useState('');
  const [editCourseDesc, setEditCourseDesc] = useState('');
  const [editCourseImage, setEditCourseImage] = useState('');
  const [courseFile, setCourseFile] = useState<File | null>(null);
  const [coursePreview, setCoursePreview] = useState<string | null>(null);
  const [savingCourse, setSavingCourse] = useState(false);

  // Drag and drop states for lessons
  const [draggingLesson, setDraggingLesson] = useState<{ moduleId: number; index: number } | null>(null);
  const [dragOverLesson, setDragOverLesson] = useState<{ moduleId: number; index: number } | null>(null);
  const [unsavedLessonOrders, setUnsavedLessonOrders] = useState<Record<number, boolean>>({});
  const [savingLessonOrders, setSavingLessonOrders] = useState<Record<number, boolean>>({});

  const fetchCourse = () => {
    fetch(`/api/admin/courses/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setCourse(data);
        setUnsavedLessonOrders({});
        setSavingLessonOrders({});
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchCourse();
  }, [id]);

  const handleModuleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
      }
      setModuleFile(selectedFile);
      setModulePreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleEditingModuleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
      }
      setEditingModuleFile(selectedFile);
      setEditingModulePreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadingModuleImage(true);
    try {
      let finalImageUrl = moduleImageUrl;
      if (moduleFile) {
        const formData = new FormData();
        formData.append('image', moduleFile);
        const uploadRes = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok) {
          finalImageUrl = uploadData.url;
        } else {
          alert('Erro ao enviar imagem de capa do módulo: ' + uploadData.error);
          setUploadingModuleImage(false);
          return;
        }
      }

      await fetch('/api/admin/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ 
          course_id: id, 
          title: moduleTitle, 
          order_index: (course?.modules.length || 0) + 1,
          image_url: finalImageUrl || null
        })
      });

      setIsAddingModule(false);
      setModuleTitle('');
      setModuleImageUrl('');
      setModuleFile(null);
      setModulePreview(null);
      fetchCourse();
    } catch (err) { 
      console.error(err); 
    } finally {
      setUploadingModuleImage(false);
    }
  };

  const handleEditModule = (module: Module) => {
    setEditingModuleId(module.id);
    setEditingModuleTitle(module.title);
    setEditingModuleImageUrl(module.image_url || '');
    setEditingModuleFile(null);
    setEditingModulePreview(null);
  };

  const handleSaveModule = async (moduleId: number) => {
    if (!editingModuleTitle.trim()) return;
    setIsSavingModuleImage(true);
    try {
      let finalImageUrl = editingModuleImageUrl;
      if (editingModuleFile) {
        const formData = new FormData();
        formData.append('image', editingModuleFile);
        const uploadRes = await fetch('/api/admin/upload-image', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok) {
          finalImageUrl = uploadData.url;
        } else {
          alert('Erro ao enviar imagem de capa do módulo: ' + uploadData.error);
          setIsSavingModuleImage(false);
          return;
        }
      }

      const res = await fetch(`/api/admin/modules/${moduleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: editingModuleTitle, image_url: finalImageUrl || null })
      });

      if (res.ok) {
        setEditingModuleId(null);
        setEditingModuleTitle('');
        setEditingModuleImageUrl('');
        setEditingModuleFile(null);
        setEditingModulePreview(null);
        fetchCourse();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Erro ao salvar alterações do módulo');
      }
    } catch (err) { 
      console.error(err); 
    } finally {
      setIsSavingModuleImage(false);
    }
  };

  const handleDeleteModule = async (moduleId: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este módulo e todas as suas aulas? Esta ação não pode ser desfeita.')) return;
    try {
      await fetch(`/api/admin/modules/${moduleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchCourse();
    } catch (err) { console.error(err); }
  };

  const moveModule = async (index: number, direction: 'up' | 'down') => {
    if (!course) return;
    const newModules = [...course.modules];
    if (direction === 'up' && index > 0) {
      const temp = newModules[index];
      newModules[index] = newModules[index - 1];
      newModules[index - 1] = temp;
    } else if (direction === 'down' && index < newModules.length - 1) {
      const temp = newModules[index];
      newModules[index] = newModules[index + 1];
      newModules[index + 1] = temp;
    } else {
      return;
    }

    // Update UI optimistically
    setCourse({ ...course, modules: newModules });

    // Save to backend
    try {
      await fetch('/api/admin/modules/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ moduleIds: newModules.map(m => m.id) })
      });
    } catch (err) {
      console.error('Failed to reorder modules', err);
      fetchCourse(); // Revert on error
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('O arquivo deve ter no máximo 5MB.');
        return;
      }
      setLessonFile(selectedFile);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingLessonTo && !editingLessonId) return;
    
    setUploadingFile(true);
    try {
      let finalFileUrl = lessonFileUrl;

      if (lessonFile) {
        const formData = new FormData();
        formData.append('file', lessonFile);
        const uploadRes = await fetch('/api/admin/upload-file', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok) {
          finalFileUrl = uploadData.url;
        } else {
          alert('Erro ao enviar arquivo: ' + uploadData.error);
          setUploadingFile(false);
          return;
        }
      }

      if (editingLessonId) {
        await fetch(`/api/admin/lessons/${editingLessonId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ 
            title: lessonTitle, 
            video_url: lessonVideo, 
            content: lessonContent,
            file_url: finalFileUrl,
            duration: parseInt(lessonDuration) || 15
          })
        });
      } else {
        await fetch('/api/admin/lessons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ 
            module_id: addingLessonTo, 
            title: lessonTitle, 
            video_url: lessonVideo, 
            content: lessonContent,
            file_url: finalFileUrl,
            duration: parseInt(lessonDuration) || 15
          })
        });
      }

      setAddingLessonTo(null);
      setEditingLessonId(null);
      setLessonTitle('');
      setLessonVideo('');
      setLessonContent('');
      setLessonFileUrl('');
      setLessonDuration('15');
      setLessonFile(null);
      fetchCourse();
    } catch (err) { 
      console.error(err); 
    } finally {
      setUploadingFile(false);
    }
  };

  const handleEditLesson = (lesson: Lesson) => {
    setEditingLessonId(lesson.id);
    setAddingLessonTo(null);
    setLessonTitle(lesson.title);
    setLessonVideo(lesson.video_url || '');
    setLessonContent(lesson.content || '');
    setLessonFileUrl(lesson.file_url || '');
    setLessonDuration(lesson.duration !== undefined && lesson.duration !== null ? String(lesson.duration) : '15');
    setLessonFile(null);
  };

  const handleCancelLessonEdit = () => {
    setAddingLessonTo(null);
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonVideo('');
    setLessonContent('');
    setLessonFileUrl('');
    setLessonDuration('15');
    setLessonFile(null);
  };

  const handleDeleteLesson = async (lessonId: number) => {
    if (!window.confirm('Tem certeza que deseja excluir esta aula? Esta ação não pode ser desfeita.')) return;
    try {
      await fetch(`/api/admin/lessons/${lessonId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchCourse();
    } catch (err) { console.error(err); }
  };

  const handleDragStart = (e: React.DragEvent, moduleId: number, index: number) => {
    setDraggingLesson({ moduleId, index });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, moduleId: number, index: number) => {
    e.preventDefault();
    if (!draggingLesson || draggingLesson.moduleId !== moduleId) return;
    if (dragOverLesson?.moduleId !== moduleId || dragOverLesson?.index !== index) {
      setDragOverLesson({ moduleId, index });
    }
  };

  const handleDragEnd = () => {
    setDraggingLesson(null);
    setDragOverLesson(null);
  };

  const handleDrop = (e: React.DragEvent, targetModuleId: number, targetIndex: number) => {
    e.preventDefault();
    if (!draggingLesson) return;
    const { moduleId: sourceModuleId, index: sourceIndex } = draggingLesson;

    setDraggingLesson(null);
    setDragOverLesson(null);

    // Reordenar apenas dentro do mesmo módulo
    if (sourceModuleId !== targetModuleId) return;
    if (sourceIndex === targetIndex) return;

    if (!course) return;
    const module = course.modules.find(m => m.id === targetModuleId);
    if (!module) return;

    const newLessons = [...(module.lessons || [])];
    const [draggedLesson] = newLessons.splice(sourceIndex, 1);
    newLessons.splice(targetIndex, 0, draggedLesson);

    // Atualiza a UI localmente
    const newModules = course.modules.map(m => 
      m.id === targetModuleId ? { ...m, lessons: newLessons } : m
    );
    setCourse({ ...course, modules: newModules });
    setUnsavedLessonOrders(prev => ({ ...prev, [targetModuleId]: true }));
  };

  const moveLesson = (moduleId: number, index: number, direction: 'up' | 'down') => {
    if (!course) return;
    const module = course.modules.find(m => m.id === moduleId);
    if (!module) return;

    const newLessons = [...(module.lessons || [])];
    if (direction === 'up' && index > 0) {
      const temp = newLessons[index];
      newLessons[index] = newLessons[index - 1];
      newLessons[index - 1] = temp;
    } else if (direction === 'down' && index < newLessons.length - 1) {
      const temp = newLessons[index];
      newLessons[index] = newLessons[index + 1];
      newLessons[index + 1] = temp;
    } else {
      return;
    }

    const newModules = course.modules.map(m => 
      m.id === moduleId ? { ...m, lessons: newLessons } : m
    );
    setCourse({ ...course, modules: newModules });
    setUnsavedLessonOrders(prev => ({ ...prev, [moduleId]: true }));
  };

  const saveLessonOrder = async (moduleId: number) => {
    if (!course) return;
    const module = course.modules.find(m => m.id === moduleId);
    if (!module) return;

    setSavingLessonOrders(prev => ({ ...prev, [moduleId]: true }));
    try {
      const res = await fetch('/api/admin/lessons/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lessonIds: (module.lessons || []).map(l => l.id) })
      });
      if (res.ok) {
        setUnsavedLessonOrders(prev => {
          const next = { ...prev };
          delete next[moduleId];
          return next;
        });
        fetchCourse();
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert('Erro ao salvar a ordem das aulas: ' + (errorData.error || res.statusText));
      }
    } catch (err) {
      console.error('Failed to save lesson order', err);
      alert('Erro de rede ao salvar a ordem das aulas');
    } finally {
      setSavingLessonOrders(prev => {
        const next = { ...prev };
        delete next[moduleId];
        return next;
      });
    }
  };

  const cancelReorder = (moduleId: number) => {
    fetchCourse();
  };

  const handleCourseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 5MB.');
        return;
      }
      setCourseFile(selectedFile);
      setCoursePreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCourse(true);
    try {
      let finalImageUrl = editCourseImage;

      if (courseFile) {
        const formData = new FormData();
        formData.append('image', courseFile);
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
          setSavingCourse(false);
          return;
        }
      }

      await fetch(`/api/admin/courses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: editCourseTitle, description: editCourseDesc, image_url: finalImageUrl })
      });
      setIsEditingCourse(false);
      fetchCourse();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCourse(false);
    }
  };

  const openEditCourse = () => {
    if (!course) return;
    setEditCourseTitle(course.title);
    setEditCourseDesc(course.description || '');
    setEditCourseImage(course.image_url || '');
    setCourseFile(null);
    setCoursePreview(null);
    setIsEditingCourse(true);
  };

  if (!course) return <div className="p-8">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <Link to="/admin/courses" className="p-2 hover:bg-[var(--muted)] rounded-full transition-colors shrink-0 -ml-2 sm:ml-0">
            <ChevronLeft size={24} />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight break-words">{course.title}</h1>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] mt-1">Gerencie os módulos e aulas deste curso.</p>
          </div>
        </div>
        <button 
          onClick={openEditCourse}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-[var(--muted)] text-[var(--foreground)] rounded-md font-medium hover:bg-[var(--border)] transition-colors text-sm w-full sm:w-auto shrink-0"
        >
          <Edit2 size={18} />
          Editar Curso
        </button>
      </div>

      {/* Interactive Visual Banner with Cover Image */}
      <div className="relative h-52 sm:h-64 rounded-xl overflow-hidden border border-[var(--border)] shadow-sm bg-[var(--muted)] group/banner">
        {course.image_url ? (
          <OptimizedImage 
            src={course.image_url} 
            alt={course.title} 
            priority={true}
            targetWidth={1200}
            fallbackSrc={FALLBACK_COURSE_URL}
            className="w-full h-full"
            imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover/banner:scale-[1.02]" 
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[var(--muted-foreground)] bg-gradient-to-br from-[var(--muted)] to-[var(--border)]">
            <ImageIcon size={44} className="mb-2 text-[var(--muted-foreground)]" />
            <p className="text-sm font-medium">Sem imagem de capa</p>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-col justify-between p-4 sm:p-6">
          <div className="flex justify-end">
            <button 
              onClick={openEditCourse}
              className="flex items-center gap-2 px-3 py-1.5 bg-black/60 hover:bg-black/85 text-white rounded-md text-xs font-semibold transition-all backdrop-blur-sm border border-white/20 hover:scale-105 active:scale-95"
            >
              <Upload size={14} />
              Alterar Capa
            </button>
          </div>
          <div>
            <span className="px-2.5 py-0.5 bg-[var(--secondary)] text-white text-[10px] font-bold rounded-md uppercase tracking-wider mb-1.5 inline-block">
              CURSO ATIVO
            </span>
            <h2 className="text-xl sm:text-3xl font-bold text-white tracking-tight drop-shadow-md line-clamp-2">{course.title}</h2>
            <p className="text-gray-200 text-xs sm:text-sm mt-1 max-w-2xl line-clamp-2 drop-shadow-sm">{course.description || "Este curso ainda não possui uma descrição cadastrada."}</p>
          </div>
        </div>
      </div>

      {isEditingCourse && (
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Editar Curso</h3>
          <form onSubmit={handleSaveCourse} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Título do Curso</label>
              <input type="text" value={editCourseTitle} onChange={e => setEditCourseTitle(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descrição</label>
              <textarea value={editCourseDesc} onChange={e => setEditCourseDesc(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] h-24 text-sm" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Imagem de Capa</label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="relative w-36 h-24 sm:w-32 sm:h-20 rounded-lg overflow-hidden border-2 border-dashed border-[var(--border)] bg-[var(--muted)] flex items-center justify-center group shrink-0">
                  {(coursePreview || editCourseImage) ? (
                    <img src={coursePreview || editCourseImage} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-[var(--muted-foreground)]">Sem imagem</span>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <label className="cursor-pointer text-white p-2 rounded-full hover:bg-white/20 transition-colors">
                      <Upload size={16} />
                      <input type="file" accept="image/*" className="hidden" onChange={handleCourseFileChange} />
                    </label>
                  </div>
                </div>
                <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
                  <label className="cursor-pointer px-3 py-2 bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold rounded-md hover:bg-[var(--border)] transition-colors flex items-center justify-center gap-1.5 shrink-0">
                    <Upload size={14} />
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={handleCourseFileChange} />
                  </label>
                  <input type="url" value={editCourseImage} onChange={e => { setEditCourseImage(e.target.value); setCourseFile(null); setCoursePreview(null); }} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" placeholder="Ou cole a URL da imagem aqui" />
                </div>
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
              <button type="button" onClick={() => setIsEditingCourse(false)} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm" disabled={savingCourse}>Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium disabled:opacity-50 text-sm" disabled={savingCourse}>
                {savingCourse ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex justify-end">
        <button 
          onClick={() => setIsAddingModule(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-[var(--secondary)] text-white rounded-md font-medium hover:bg-[var(--secondary)]/90 transition-colors text-sm w-full sm:w-auto"
        >
          <Plus size={20} />
          Novo Módulo
        </button>
      </div>

      {isAddingModule && (
        <div className="p-4 sm:p-6 bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm space-y-4">
          <h3 className="text-lg font-semibold">Adicionar Módulo</h3>
          <form onSubmit={handleAddModule} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Título do Módulo</label>
              <input 
                type="text" 
                value={moduleTitle}
                onChange={e => setModuleTitle(e.target.value)}
                placeholder="Ex: Módulo 1: Introdução"
                className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Imagem de Capa (Opcional)</label>
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-[var(--muted)]/30 p-3.5 sm:p-4 rounded-lg border border-[var(--border)]">
                <div className="relative w-36 h-24 rounded-lg overflow-hidden border-2 border-dashed border-[var(--border)] bg-[var(--muted)] flex items-center justify-center group shrink-0">
                  {modulePreview || moduleImageUrl ? (
                    <img 
                      src={modulePreview || moduleImageUrl} 
                      alt="Preview do Módulo" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="text-[var(--muted-foreground)]" size={24} />
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <label className="cursor-pointer text-white p-2 rounded-full hover:bg-white/20 transition-colors">
                      <Upload size={18} />
                      <input type="file" accept="image/*" className="hidden" onChange={handleModuleFileChange} />
                    </label>
                  </div>
                </div>
                
                <div className="flex-1 w-full space-y-2">
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Faça upload de uma capa ou cole uma URL direta de imagem abaixo:
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <label className="cursor-pointer px-3 py-2 sm:py-1.5 bg-[var(--muted)] border border-[var(--border)] text-xs font-semibold rounded-md hover:bg-[var(--border)] transition-colors flex items-center justify-center gap-1.5 shrink-0">
                      <Upload size={14} />
                      Upload
                      <input type="file" accept="image/*" className="hidden" onChange={handleModuleFileChange} />
                    </label>
                    <input 
                      type="url" 
                      value={moduleImageUrl}
                      onChange={e => { setModuleImageUrl(e.target.value); setModuleFile(null); setModulePreview(null); }}
                      className="w-full px-3 py-2 sm:py-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--secondary)]"
                      placeholder="https://exemplo.com/imagem-modulo.jpg"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
              <button type="button" onClick={() => { setIsAddingModule(false); setModuleFile(null); setModulePreview(null); }} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm" disabled={uploadingModuleImage}>Cancelar</button>
              <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium disabled:opacity-50 hover:bg-[var(--secondary)]/90 transition-all text-sm" disabled={uploadingModuleImage}>
                {uploadingModuleImage ? 'Enviando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-6">
        {course.modules.map((module, index) => (
          <div key={module.id} className="bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-sm overflow-hidden">
            <div className="p-3.5 sm:p-4 bg-[var(--muted)]/50 border-b border-[var(--border)] flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 justify-between items-start sm:items-center">
              <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0 w-full sm:w-auto">
                <div className="flex flex-col gap-1 shrink-0">
                  <button 
                    onClick={() => moveModule(index, 'up')}
                    disabled={index === 0}
                    className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-30 disabled:hover:text-[var(--muted-foreground)] transition-colors"
                    title="Mover para cima"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button 
                    onClick={() => moveModule(index, 'down')}
                    disabled={index === course.modules.length - 1}
                    className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] disabled:opacity-30 disabled:hover:text-[var(--muted-foreground)] transition-colors"
                    title="Mover para baixo"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0 flex-1">
                  <h3 className="font-bold text-base sm:text-lg break-words">{module.title}</h3>
                  {module.image_url ? (
                    <div className="relative group/mini h-9 w-14 sm:h-10 sm:w-16 rounded overflow-hidden border border-[var(--border)] bg-[var(--muted)] shrink-0">
                      <OptimizedImage 
                        src={module.image_url} 
                        alt={module.title} 
                        targetWidth={160}
                        quality={75}
                        fallbackSrc={FALLBACK_COURSE_URL}
                        className="h-full w-full"
                        imgClassName="h-full w-full object-cover" 
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/mini:opacity-100 transition-opacity flex items-center justify-center pointer-events-none z-10">
                        <ImageIcon size={10} className="text-white" />
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10px] px-1.5 py-0.5 bg-[var(--muted)] border border-[var(--border)] text-[var(--muted-foreground)] rounded font-mono shrink-0">Sem capa</span>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => handleEditModule(module)} className="p-1.5 text-[var(--muted-foreground)] hover:text-[var(--secondary)] transition-colors" title="Editar Módulo">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDeleteModule(module.id)} className="p-1.5 text-[var(--muted-foreground)] hover:text-red-500 transition-colors" title="Excluir Módulo">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
                {unsavedLessonOrders[module.id] && (
                  <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg flex-wrap">
                    <span className="text-xs text-amber-600 font-semibold hidden sm:inline">Ordem alterada!</span>
                    <button
                      onClick={() => saveLessonOrder(module.id)}
                      disabled={savingLessonOrders[module.id]}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-md shadow-sm transition-colors flex items-center gap-1 disabled:opacity-50"
                    >
                      <Check size={12} /> {savingLessonOrders[module.id] ? 'Salvando...' : 'Confirmar Ordem'}
                    </button>
                    <button
                      onClick={() => cancelReorder(module.id)}
                      disabled={savingLessonOrders[module.id]}
                      className="px-2.5 py-1 bg-slate-500 hover:bg-slate-600 text-white text-xs font-semibold rounded-md transition-colors disabled:opacity-50"
                    >
                      Descartar
                    </button>
                  </div>
                )}
                <button 
                  onClick={() => setAddingLessonTo(module.id)}
                  className="text-sm font-medium text-[var(--secondary)] hover:underline flex items-center gap-1 ml-auto sm:ml-0"
                >
                  <Plus size={16} /> Adicionar Aula
                </button>
              </div>
            </div>

            {addingLessonTo === module.id && !editingLessonId && (
              <div className="p-4 sm:p-6 border-b border-[var(--border)] bg-[var(--background)]">
                <h4 className="font-semibold mb-4 text-sm sm:text-base">Nova Aula para: {module.title}</h4>
                <form onSubmit={handleAddLesson} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-3 col-span-1">
                      <label className="block text-sm font-medium mb-1">Título da Aula</label>
                      <input type="text" value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Duração (minutos)</label>
                      <input type="number" min="0" value={lessonDuration} onChange={e => setLessonDuration(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] font-mono text-sm" required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Link do Vimeo (Player URL)</label>
                    <input type="url" value={lessonVideo} onChange={e => setLessonVideo(e.target.value)} placeholder="Ex: https://player.vimeo.com/video/123456789" className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" />
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">Use o link de incorporação (embed) do Vimeo.</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Conteúdo / Material de Apoio</label>
                    <textarea value={lessonContent} onChange={e => setLessonContent(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] h-24 text-sm" placeholder="Texto de apoio, links para PDFs, etc." />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Arquivo Anexo (Opcional)</label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                      <div className="flex-1">
                        <input 
                          type="url" 
                          value={lessonFileUrl} 
                          onChange={e => { setLessonFileUrl(e.target.value); setLessonFile(null); }} 
                          placeholder="Cole a URL do arquivo ou faça upload" 
                          className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" 
                        />
                      </div>
                      <div className="shrink-0">
                        <label className="cursor-pointer flex items-center justify-center gap-2 px-4 py-2 bg-[var(--muted)] hover:bg-[var(--border)] rounded-md transition-colors text-sm font-medium">
                          <Upload size={16} />
                          {lessonFile ? 'Arquivo Selecionado' : 'Fazer Upload'}
                          <input type="file" className="hidden" onChange={handleFileChange} />
                        </label>
                      </div>
                    </div>
                    {lessonFile && <p className="text-xs text-[var(--secondary)] mt-1">Arquivo: {lessonFile.name}</p>}
                  </div>
                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
                    <button type="button" onClick={handleCancelLessonEdit} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm" disabled={uploadingFile}>Cancelar</button>
                    <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium disabled:opacity-50 text-sm" disabled={uploadingFile}>
                      {uploadingFile ? 'Salvando...' : 'Salvar Aula'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="divide-y divide-[var(--border)]">
              {(module.lessons || []).map((lesson, index) => {
                const isDragging = draggingLesson && draggingLesson.moduleId === module.id && draggingLesson.index === index;
                const isDragOver = dragOverLesson && dragOverLesson.moduleId === module.id && dragOverLesson.index === index;

                return (
                  <div 
                    key={lesson.id} 
                    className={`flex flex-col transition-all duration-200 ${
                      isDragging ? 'opacity-40 bg-[var(--muted)] border-dashed border-2 border-[var(--secondary)]/40' : ''
                    } ${
                      isDragOver && !isDragging ? 'bg-[var(--secondary)]/10 border-t-2 border-b-2 border-dashed border-[var(--secondary)]/60' : ''
                    }`}
                    draggable={editingLessonId !== lesson.id}
                    onDragStart={(e) => handleDragStart(e, module.id, index)}
                    onDragOver={(e) => handleDragOver(e, module.id, index)}
                    onDragEnd={handleDragEnd}
                    onDrop={(e) => handleDrop(e, module.id, index)}
                  >
                    {editingLessonId === lesson.id ? (
                      <div className="p-4 sm:p-6 bg-[var(--background)] border-b border-[var(--border)]">
                        <h4 className="font-semibold mb-4">Editar Aula</h4>
                        <form onSubmit={handleAddLesson} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-3 col-span-1">
                              <label className="block text-sm font-medium mb-1">Título da Aula</label>
                              <input type="text" value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" required />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Duração (minutos)</label>
                              <input type="number" min="0" value={lessonDuration} onChange={e => setLessonDuration(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] font-mono text-sm" required />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1">Link do Vimeo (Player URL)</label>
                            <input type="url" value={lessonVideo} onChange={e => setLessonVideo(e.target.value)} placeholder="Ex: https://player.vimeo.com/video/123456789" className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1">Conteúdo / Material de Apoio</label>
                            <textarea value={lessonContent} onChange={e => setLessonContent(e.target.value)} className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] h-24 text-sm" />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-1">Arquivo Anexo (Opcional)</label>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                              <div className="flex-1">
                                <input 
                                  type="url" 
                                  value={lessonFileUrl} 
                                  onChange={e => { setLessonFileUrl(e.target.value); setLessonFile(null); }} 
                                  placeholder="Cole a URL do arquivo ou faça upload" 
                                  className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm" 
                                />
                              </div>
                              <div className="shrink-0">
                                <label className="cursor-pointer flex items-center justify-center gap-2 px-4 py-2 bg-[var(--muted)] hover:bg-[var(--border)] rounded-md transition-colors text-sm font-medium">
                                  <Upload size={16} />
                                  {lessonFile ? 'Arquivo Selecionado' : 'Fazer Upload'}
                                  <input type="file" className="hidden" onChange={handleFileChange} />
                                </label>
                              </div>
                            </div>
                            {lessonFile && <p className="text-xs text-[var(--secondary)] mt-1">Arquivo: {lessonFile.name}</p>}
                          </div>
                          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
                            <button type="button" onClick={handleCancelLessonEdit} className="px-4 py-2 border border-[var(--border)] rounded-md font-medium hover:bg-[var(--muted)] text-sm" disabled={uploadingFile}>Cancelar</button>
                            <button type="submit" className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md font-medium disabled:opacity-50 text-sm" disabled={uploadingFile}>
                              {uploadingFile ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                          </div>
                        </form>
                      </div>
                    ) : (
                      <div className="p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-4 hover:bg-[var(--muted)]/30 transition-colors">
                        <div className="flex items-center gap-1 self-center shrink-0">
                          <div 
                            className="hidden sm:flex cursor-grab active:cursor-grabbing text-[var(--muted-foreground)] hover:text-[var(--secondary)] p-1 hover:bg-[var(--muted)] rounded-md transition-colors items-center justify-center"
                            title="Clique e arraste para reordenar esta aula"
                          >
                            <GripVertical size={16} />
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveLesson(module.id, index, 'up')}
                              disabled={index === 0}
                              className="p-1 text-[var(--muted-foreground)] hover:text-[var(--secondary)] disabled:opacity-20 hover:bg-[var(--muted)] rounded transition-colors"
                              title="Mover aula para cima"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveLesson(module.id, index, 'down')}
                              disabled={index === (module.lessons?.length || 0) - 1}
                              className="p-1 text-[var(--muted-foreground)] hover:text-[var(--secondary)] disabled:opacity-20 hover:bg-[var(--muted)] rounded transition-colors"
                              title="Mover aula para baixo"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1 text-[var(--muted-foreground)] shrink-0 hidden sm:block">
                          <Video size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-medium text-sm sm:text-base break-words">{index + 1}. {lesson.title}</h4>
                            <span className="text-[10px] bg-[var(--border)] text-[var(--muted-foreground)] px-2 py-0.5 rounded-full font-medium font-mono shrink-0">
                              {lesson.duration !== undefined && lesson.duration !== null ? lesson.duration : 15} min
                            </span>
                          </div>
                          {lesson.video_url && <p className="text-xs text-[var(--secondary)] mt-1 truncate">{lesson.video_url}</p>}
                          {lesson.file_url && (
                            <div className="flex items-center gap-1 text-xs text-[var(--secondary)] mt-1">
                              <FileText size={12} className="shrink-0" />
                              <span className="truncate">Anexo disponível</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button 
                            onClick={() => handleEditLesson(lesson)}
                            className="p-1.5 sm:p-2 text-[var(--muted-foreground)] hover:text-[var(--secondary)] hover:bg-[var(--muted)] rounded-md transition-colors"
                            title="Editar Aula"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDeleteLesson(lesson.id)}
                            className="p-1.5 sm:p-2 text-[var(--muted-foreground)] hover:text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                            title="Excluir Aula"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {(module.lessons || []).length === 0 && !addingLessonTo && (
                <div className="p-6 text-center text-[var(--muted-foreground)] text-sm">
                  Nenhuma aula cadastrada neste módulo.
                </div>
              )}
            </div>
          </div>
        ))}

        {course.modules.length === 0 && !isAddingModule && (
          <div className="p-12 text-center border border-dashed border-[var(--border)] rounded-xl">
            <p className="text-[var(--muted-foreground)]">Nenhum módulo cadastrado. Crie o primeiro módulo para começar a adicionar aulas.</p>
          </div>
        )}
      </div>

      {/* Modern Modal for Editing Module Details and Cover Image */}
      {editingModuleId !== null && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] max-w-lg w-full p-5 sm:p-6 shadow-2xl relative my-4 sm:my-8 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            <button 
              onClick={() => { setEditingModuleId(null); setEditingModuleFile(null); setEditingModulePreview(null); }}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              title="Fechar"
            >
              <X size={20} />
            </button>
            
            <h2 className="text-lg sm:text-xl font-bold mb-1 pr-8">Editar Módulo</h2>
            <p className="text-xs text-[var(--muted-foreground)] mb-5 sm:mb-6">
              Altere o título ou a imagem de capa deste módulo.
            </p>
            
            <form onSubmit={(e) => { e.preventDefault(); handleSaveModule(editingModuleId); }} className="space-y-4 sm:space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Título do Módulo</label>
                <input 
                  type="text" 
                  value={editingModuleTitle}
                  onChange={e => setEditingModuleTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-md border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]/50 transition-all"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold mb-1.5">Imagem de Capa (Atual ou Nova)</label>
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-[var(--muted)]/30 p-3.5 sm:p-4 rounded-lg border border-[var(--border)]">
                  <div className="relative w-36 h-24 rounded-lg overflow-hidden border-2 border-dashed border-[var(--border)] bg-[var(--muted)] flex items-center justify-center group shrink-0">
                    {(editingModulePreview || editingModuleImageUrl) ? (
                      <img 
                        src={editingModulePreview || editingModuleImageUrl} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="text-[var(--muted-foreground)]" size={24} />
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <label className="cursor-pointer text-white p-2 rounded-full hover:bg-white/20 transition-colors">
                        <Upload size={18} />
                        <input type="file" accept="image/*" className="hidden" onChange={handleEditingModuleFileChange} />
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
                        <input type="file" accept="image/*" className="hidden" onChange={handleEditingModuleFileChange} />
                      </label>
                      <input 
                        type="url" 
                        value={editingModuleImageUrl}
                        onChange={e => { setEditingModuleImageUrl(e.target.value); setEditingModuleFile(null); setEditingModulePreview(null); }}
                        className="w-full px-3 py-2 sm:py-1.5 rounded-md border border-[var(--border)] bg-[var(--background)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--secondary)]"
                        placeholder="https://exemplo.com/imagem-modulo.jpg"
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 pt-3 border-t border-[var(--border)]">
                <button 
                  type="button" 
                  onClick={() => { setEditingModuleId(null); setEditingModuleFile(null); setEditingModulePreview(null); }}
                  className="px-4 py-2 border border-[var(--border)] rounded-md text-sm font-semibold hover:bg-[var(--muted)] transition-colors"
                  disabled={isSavingModuleImage}
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSavingModuleImage}
                  className="px-4 py-2 bg-[var(--secondary)] text-white rounded-md text-sm font-semibold disabled:opacity-50 hover:bg-[var(--secondary)]/90 transition-colors shadow-md shadow-[var(--secondary)]/20"
                >
                  {isSavingModuleImage ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

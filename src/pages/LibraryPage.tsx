import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Calculator, 
  ExternalLink, 
  FolderSymlink, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  X, 
  CheckCircle, 
  AlertCircle, 
  Link as LinkIcon,
  FileText,
  Bookmark,
  Sparkles,
  Table,
  Zap,
  BarChart3,
  Globe,
  ListTodo,
  ShieldCheck,
  MessageCircle,
  Video,
  Star,
  Users,
  Eye,
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from '../components/OptimizedImage';
import { getOptimizedImageUrl, handleImageFallback, FALLBACK_COURSE_URL } from '../utils/imageOptimizer';
import { toSafeExternalUrl, toSafeNavigationUrl } from '../utils/safeUrl';

type LibraryLink = {
  id: number;
  title: string;
  description: string;
  url: string;
  category: string;
  image_url: string;
  order_index: number;
  created_at?: string;
};

type InternalTool = {
  id: number;
  title: string;
  description: string;
  url: string;
  badge: string;
  button_label: string;
  icon: string;
  order_index: number;
  enabled: boolean;
};

const TOOL_ICON_OPTIONS = [
  { id: 'Calculator', label: 'Calculadora' },
  { id: 'Table', label: 'Planilha / Tabela' },
  { id: 'Sparkles', label: 'Destaque / IA' },
  { id: 'Zap', label: 'Ação Rápida' },
  { id: 'BarChart3', label: 'Métricas / Gráficos' },
  { id: 'FileText', label: 'Documento' },
  { id: 'Globe', label: 'Sistema Web' },
  { id: 'ListTodo', label: 'Checklist / Tarefas' },
  { id: 'FolderSymlink', label: 'Pasta / Arquivos' },
  { id: 'ShieldCheck', label: 'Suporte / Garantia' },
  { id: 'MessageCircle', label: 'Chat / WhatsApp' },
  { id: 'Video', label: 'Vídeo / Aula' },
  { id: 'Star', label: 'Favorito / VIP' },
  { id: 'Users', label: 'Comunidade' },
];

export function LibraryPage() {
  const { user, token } = useAuth();
  const [links, setLinks] = useState<LibraryLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');

  // Modal State for Admin
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LibraryLink | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    url: '',
    category: 'Ferramentas',
    image_url: ''
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Internal Tools State
  const [internalTools, setInternalTools] = useState<InternalTool[]>([]);
  const [loadingTools, setLoadingTools] = useState(true);
  const [isToolModalOpen, setIsToolModalOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<InternalTool | null>(null);
  const [toolFormData, setToolFormData] = useState({
    title: '',
    description: '',
    url: '',
    badge: 'SISTEMA INTERNO',
    button_label: 'Acessar Ferramenta',
    icon: 'Calculator',
    enabled: true,
  });
  const [submittingTool, setSubmittingTool] = useState(false);
  const [toolFeedback, setToolFeedback] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [confirmDeleteToolId, setConfirmDeleteToolId] = useState<number | null>(null);
  const [confirmDeleteInModal, setConfirmDeleteInModal] = useState(false);

  // Fetch Internal Tools
  const fetchInternalTools = async () => {
    setLoadingTools(true);
    try {
      const isAdmin = user?.role === 'ADMIN' && Boolean(token);
      const endpoint = isAdmin ? '/api/admin/internal-tools' : '/api/internal-tools';
      const res = await fetch(endpoint, {
        headers: isAdmin ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        setInternalTools(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Erro ao buscar ferramentas internas:', err);
    } finally {
      setLoadingTools(false);
    }
  };

  // Fetch Links
  const fetchLinks = () => {
    setLoading(true);
    fetch('/api/client/library-links', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then((data: LibraryLink[]) => {
        setLinks(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Erro ao buscar biblioteca:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchLinks();
  }, [token]);

  useEffect(() => {
    fetchInternalTools();
  }, [token, user?.role]);

  const renderToolIcon = (iconName: string, className = 'w-6 h-6 sm:w-7 sm:h-7 text-green-400') => {
    switch (iconName) {
      case 'Table': return <Table className={className} />;
      case 'Sparkles': return <Sparkles className={className} />;
      case 'Zap': return <Zap className={className} />;
      case 'BarChart3': return <BarChart3 className={className} />;
      case 'FileText': return <FileText className={className} />;
      case 'Globe': return <Globe className={className} />;
      case 'ListTodo': return <ListTodo className={className} />;
      case 'FolderSymlink': return <FolderSymlink className={className} />;
      case 'ShieldCheck': return <ShieldCheck className={className} />;
      case 'MessageCircle': return <MessageCircle className={className} />;
      case 'Video': return <Video className={className} />;
      case 'Star': return <Star className={className} />;
      case 'Users': return <Users className={className} />;
      case 'Calculator':
      default:
        return <Calculator className={className} />;
    }
  };

  const handleOpenAddToolModal = () => {
    setEditingTool(null);
    setToolFormData({
      title: '',
      description: '',
      url: '',
      badge: 'SISTEMA INTERNO',
      button_label: 'Acessar Ferramenta',
      icon: 'Calculator',
      enabled: true,
    });
    setToolFeedback(null);
    setConfirmDeleteInModal(false);
    setIsToolModalOpen(true);
  };

  const handleOpenEditToolModal = (tool: InternalTool) => {
    setEditingTool(tool);
    setToolFormData({
      title: tool.title,
      description: tool.description || '',
      url: tool.url,
      badge: tool.badge || 'SISTEMA INTERNO',
      button_label: tool.button_label || 'Acessar Ferramenta',
      icon: tool.icon || 'Calculator',
      enabled: tool.enabled !== false,
    });
    setToolFeedback(null);
    setConfirmDeleteInModal(false);
    setIsToolModalOpen(true);
  };

  const handleSubmitTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolFormData.title.trim() || !toolFormData.url.trim()) {
      setToolFeedback({ type: 'error', text: 'Preencha o título e a URL/rota de destino.' });
      return;
    }

    setSubmittingTool(true);
    setToolFeedback(null);

    const endpoint = editingTool
      ? `/api/admin/internal-tools/${editingTool.id}`
      : '/api/admin/internal-tools';
    const method = editingTool ? 'PUT' : 'POST';

    try {
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: toolFormData.title.trim(),
          description: toolFormData.description.trim(),
          url: toolFormData.url.trim(),
          badge: toolFormData.badge.trim() || 'SISTEMA INTERNO',
          button_label: toolFormData.button_label.trim() || 'Acessar Ferramenta',
          icon: toolFormData.icon,
          enabled: toolFormData.enabled,
        }),
      });

      if (res.ok) {
        setIsToolModalOpen(false);
        fetchInternalTools();
      } else {
        const errData = await res.json();
        setToolFeedback({ type: 'error', text: errData.error || 'Erro ao salvar ferramenta.' });
      }
    } catch (err) {
      setToolFeedback({ type: 'error', text: 'Erro de conexão ao salvar ferramenta.' });
    } finally {
      setSubmittingTool(false);
    }
  };

  const handleDeleteTool = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/internal-tools/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setConfirmDeleteToolId(null);
        setConfirmDeleteInModal(false);
        if (editingTool?.id === id) {
          setIsToolModalOpen(false);
          setEditingTool(null);
        }
        fetchInternalTools();
      } else {
        const errData = await res.json().catch(() => ({}));
        setToolFeedback({ type: 'error', text: errData.error || 'Erro ao excluir ferramenta.' });
      }
    } catch (err) {
      console.error(err);
      setToolFeedback({ type: 'error', text: 'Erro de conexão ao excluir ferramenta.' });
    }
  };

  const handleOpenAddModal = () => {
    setEditingLink(null);
    setFormData({
      title: '',
      description: '',
      url: '',
      category: 'Ferramentas',
      image_url: ''
    });
    setFeedback(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (link: LibraryLink) => {
    setEditingLink(link);
    setFormData({
      title: link.title,
      description: link.description || '',
      url: link.url,
      category: link.category || 'Ferramentas',
      image_url: link.image_url || ''
    });
    setFeedback(null);
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    
    setUploadingImage(true);
    setFeedback(null);

    const data = new FormData();
    data.append('image', file);

    try {
      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: data
      });
      const result = await res.json();
      if (res.ok && result.url) {
        setFormData(prev => ({ ...prev, image_url: result.url }));
        setFeedback({ type: 'success', text: 'Imagem enviada com sucesso!' });
      } else {
        setFeedback({ type: 'error', text: result.error || 'Erro ao fazer upload da imagem' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: 'Erro ao fazer upload da imagem' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.url.trim()) {
      setFeedback({ type: 'error', text: 'Preencha o título e a URL.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const endpoint = editingLink ? `/api/admin/library-links/${editingLink.id}` : '/api/admin/library-links';
    const method = editingLink ? 'PUT' : 'POST';

    try {
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchLinks();
      } else {
        const errData = await res.json();
        setFeedback({ type: 'error', text: errData.error || 'Erro ao salvar link.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: 'Erro de conexão ao salvar link.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLink = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja remover este link da biblioteca?')) return;

    try {
      const res = await fetch(`/api/admin/library-links/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchLinks();
      } else {
        alert('Erro ao excluir link.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao excluir link.');
    }
  };

  // Categories list
  const categories = ['Todos', ...Array.from(new Set(links.map(l => l.category || 'Ferramentas')))];

  // Filtered links
  const filteredLinks = links.filter(link => {
    const matchesSearch = link.title.toLowerCase().includes(search.toLowerCase()) ||
                          (link.description && link.description.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = selectedCategory === 'Todos' || link.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="bg-[#050505] text-white min-h-[calc(100vh-4rem)] pb-24 sm:pb-20 select-none overflow-x-clip">
      {/* Banner / Header */}
      <div className="relative py-10 sm:py-16 md:py-24 bg-[#070b08] overflow-hidden border-b border-green-500/25 flex flex-col items-center justify-center text-center">
        {/* Ambient Luminous Green glow sphere */}
        <div className="absolute w-[500px] h-[500px] bg-[#22c55e]/15 blur-[130px] rounded-full pointer-events-none -top-32 left-1/2 -translate-x-1/2" />

        <div className="relative z-10 max-w-4xl px-4 sm:px-6">
          <span className="text-[10px] md:text-xs font-bold text-green-400 tracking-[0.2em] sm:tracking-[0.25em] uppercase font-mono mb-3 animate-pulse flex items-center justify-center gap-2">
            <FolderSymlink size={16} className="shrink-0" />
            Acervo Exclusivo de Recursos
          </span>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-wider sm:tracking-[0.15em] uppercase text-white drop-shadow-[0_0_20px_rgba(34,197,94,0.35)] leading-tight">
            Biblioteca de Arquivos & Links
          </h1>
          <p className="text-xs md:text-sm text-[var(--muted-foreground)] tracking-normal sm:tracking-widest uppercase mt-3 sm:mt-4 max-w-2xl mx-auto leading-relaxed opacity-80 font-mono">
            Acesse calculadoras, planilhas, modelos, direcionamentos e links essenciais para acelerar suas metas.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 sm:mt-12 space-y-10 sm:space-y-12">
        
        {/* ======================================================== */}
        {/* DYNAMIC CARDS: FERRAMENTAS PRINCIPAIS / SISTEMAS INTERNOS */}
        {/* ======================================================== */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-white/95 flex items-center gap-2.5 uppercase font-sans">
              <span className="w-2.5 h-2.5 rounded-full bg-green-400 shadow-[0_0_12px_rgba(34,197,94,0.75)] animate-pulse shrink-0" />
              Ferramentas Principais
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-green-400 bg-green-500/12 border border-green-500/30 px-3 py-1 rounded-full uppercase tracking-wider sm:tracking-widest flex items-center gap-1.5 w-fit">
                <Sparkles size={13} />
                Sistemas Internos
              </span>
              {user?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={handleOpenAddToolModal}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#18b853] hover:to-[#4ade80] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-green-500/20 transition-all hover:scale-[1.02] cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Nova Ferramenta</span>
                </button>
              )}
            </div>
          </div>

          {loadingTools ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {[1, 2].map(i => (
                <div key={i} className="h-48 rounded-2xl bg-[#0b120d] border border-green-500/20 animate-pulse" />
              ))}
            </div>
          ) : internalTools.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {internalTools.map((tool, idx) => {
                const isExternal = tool.url.startsWith('http://') || tool.url.startsWith('https://');
                const isConfirmingDelete = confirmDeleteToolId === tool.id;

                return (
                  <motion.div
                    key={tool.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    whileHover={{ y: -4 }}
                    className={`group relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0b120d] via-[#070b08] to-[#0c140e] border border-green-500/30 hover:border-green-400/70 transition-all duration-500 p-5 sm:p-6 shadow-xl shadow-green-500/10 hover:shadow-green-500/20 flex flex-col justify-between gap-5 sm:gap-6 ${
                      !tool.enabled ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-green-400/15 to-transparent -skew-x-[25deg] -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-out pointer-events-none z-10" />

                    <div className="flex flex-col sm:flex-row items-start justify-between gap-4 z-10">
                      <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 flex-1 min-w-0">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/30 border border-green-400/40 flex items-center justify-center text-green-400 shadow-lg shadow-green-500/20 group-hover:scale-105 transition-transform duration-500">
                          {renderToolIcon(tool.icon, 'w-6 h-6 sm:w-7 sm:h-7 text-green-400 drop-shadow-[0_0_12px_rgba(34,197,94,0.65)]')}
                        </div>

                        <div className="space-y-1 text-left min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] uppercase font-bold tracking-widest text-green-400 font-mono bg-green-500/12 px-2.5 py-0.5 rounded border border-green-500/30 inline-block">
                              {tool.badge || 'SISTEMA INTERNO'}
                            </span>
                            {!tool.enabled && user?.role === 'ADMIN' && (
                              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 font-mono bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 inline-flex items-center gap-1">
                                <EyeOff size={10} />
                                Oculta
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg md:text-xl font-black text-white group-hover:text-green-400 transition-colors tracking-tight">
                            {tool.title}
                          </h3>
                          {tool.description && (
                            <p className="text-xs text-white/70 leading-relaxed">
                              {tool.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {user?.role === 'ADMIN' && (
                        <div className="flex items-center gap-1 bg-[#111613] p-1 rounded-lg border border-white/10 shrink-0 self-end sm:self-start">
                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5 px-1.5 py-0.5">
                              <span className="text-[10px] font-mono text-red-400 uppercase">Excluir?</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteTool(tool.id)}
                                className="px-2 py-0.5 text-[10px] font-bold uppercase bg-red-500 hover:bg-red-600 text-white rounded cursor-pointer"
                              >
                                Sim
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteToolId(null)}
                                className="px-1.5 py-0.5 text-[10px] font-mono text-white/60 hover:text-white cursor-pointer"
                              >
                                Não
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditToolModal(tool)}
                                className="p-1.5 text-white/60 hover:text-green-400 transition-colors cursor-pointer"
                                title="Editar ferramenta interna"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteToolId(tool.id)}
                                className="p-1.5 text-white/60 hover:text-red-400 transition-colors cursor-pointer"
                                title="Excluir ferramenta interna"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="z-10 pt-1 sm:pt-2">
                      {isExternal ? (
                        <a
                          href={toSafeExternalUrl(tool.url) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#18b853] hover:to-[#4ade80] text-white font-bold text-xs uppercase tracking-wider sm:tracking-[0.15em] rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_28px_rgba(34,197,94,0.45)] hover:scale-[1.01] transition-all duration-300 cursor-pointer"
                        >
                          <span>{tool.button_label || 'Acessar Ferramenta'}</span>
                          <ExternalLink size={15} className="shrink-0" />
                        </a>
                      ) : (
                        <Link
                          to={toSafeNavigationUrl(tool.url) || '/library'}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:from-[#18b853] hover:to-[#4ade80] text-white font-bold text-xs uppercase tracking-wider sm:tracking-[0.15em] rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_28px_rgba(34,197,94,0.45)] hover:scale-[1.01] transition-all duration-300 cursor-pointer"
                        >
                          <span>{tool.button_label || 'Acessar Ferramenta'}</span>
                          {renderToolIcon(tool.icon, 'w-[15px] h-[15px] shrink-0')}
                        </Link>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-[#0b120d] border border-green-500/20 text-white/50 space-y-3">
              <Sparkles size={28} className="mx-auto text-green-400/40" />
              <p className="text-sm font-light">Nenhuma ferramenta interna cadastrada no momento.</p>
              {user?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={handleOpenAddToolModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 text-green-400 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Criar Primeira Ferramenta</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* CUSTOM LINKS SECTION & CONTROLS                          */}
        {/* ======================================================== */}
        <div className="space-y-6 pt-4 border-t border-white/5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-white/95 flex items-center gap-2.5 uppercase font-sans">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--secondary)] shadow-[0_0_10px_var(--secondary)] animate-pulse shrink-0" />
                Links e Arquivos Adicionais
              </h2>
              <p className="text-xs text-white/50 font-mono">
                Explore os materiais de apoio disponibilizados pela equipe.
              </p>
            </div>

            {user?.role === 'ADMIN' && (
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--secondary)] hover:bg-[var(--secondary)]/90 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-[var(--secondary)]/20 transition-all hover:scale-[1.02] cursor-pointer w-full md:w-auto"
              >
                <Plus size={16} />
                <span>Adicionar Novo Link</span>
              </button>
            )}
          </div>

          {/* Search and Category Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 bg-[#0b0e0c] p-3 rounded-xl border border-white/5">
            <div className="relative w-full sm:w-72">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                placeholder="Buscar links..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[#111613] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[var(--secondary)]"
              />
            </div>

            {categories.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto w-full pb-1 sm:pb-0 scrollbar-none">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[var(--secondary)] text-white font-bold shadow-md shadow-[var(--secondary)]/20'
                        : 'bg-[#111613] text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Links Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-44 bg-[#0b0e0c] rounded-xl border border-white/5 animate-pulse" />
              ))}
            </div>
          ) : filteredLinks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLinks.map((link, idx) => (
                <motion.div
                  key={link.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="group relative rounded-xl bg-[#0b0e0c] border border-white/5 hover:border-[var(--secondary)]/40 transition-all duration-300 p-5 flex flex-col justify-between overflow-hidden shadow-lg"
                >
                  {/* Hover shine effect */}
                  <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-[25deg] -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-out pointer-events-none" />

                  <div className="space-y-3 z-10">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[10px] font-mono font-bold text-[var(--secondary)] bg-[var(--secondary)]/10 border border-[var(--secondary)]/20 px-2.5 py-0.5 rounded uppercase tracking-wider">
                        {link.category || 'RECURSO'}
                      </span>

                      {user?.role === 'ADMIN' && (
                        <div className="flex items-center gap-1 bg-[#111613] p-1 rounded-lg border border-white/5">
                          <button
                            onClick={() => handleOpenEditModal(link)}
                            className="p-1 text-white/60 hover:text-[var(--secondary)] transition-colors"
                            title="Editar"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteLink(link.id)}
                            className="p-1 text-white/60 hover:text-red-400 transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    {link.image_url && (
                      <div className="w-full h-32 rounded-lg overflow-hidden bg-[#111613]">
                        <OptimizedImage
                          src={link.image_url}
                          alt={link.title}
                          targetWidth={400}
                          quality={75}
                          fallbackSrc={FALLBACK_COURSE_URL}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <h3 className="font-bold text-white text-base group-hover:text-[var(--secondary)] transition-colors leading-snug">
                        {link.title}
                      </h3>
                      {link.description && (
                        <p className="text-xs text-white/60 line-clamp-2 leading-relaxed">
                          {link.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-white/5 z-10 flex items-center justify-between">
                    <span className="text-[10px] text-white/40 font-mono truncate max-w-[180px]">
                      {link.url.replace(/^https?:\/\//, '')}
                    </span>
                    <a
                      href={toSafeExternalUrl(link.url) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--secondary)] hover:underline tracking-wider uppercase font-mono"
                    >
                      <span>Acessar</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>

                  <div className="absolute bottom-0 left-0 h-0.5 bg-[var(--secondary)] w-1/4 transition-all duration-500 group-hover:w-full" />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center rounded-2xl bg-[#0b0e0c] border border-white/5 text-white/40 space-y-2">
              <Bookmark size={32} className="mx-auto opacity-30" />
              <p className="text-sm font-light">Nenhum link adicional encontrado nesta categoria.</p>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL PARA O ADMIN ADICIONAR / EDITAR LINK                */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0b0e0c] border border-white/10 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative text-left my-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5 sm:mb-6">
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <LinkIcon className="text-[var(--secondary)] shrink-0" size={20} />
                  {editingLink ? 'Editar Link da Biblioteca' : 'Adicionar Novo Link'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 text-white/50 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {feedback && (
                <div className={`p-3 rounded-xl mb-4 text-xs flex items-center gap-2 ${
                  feedback.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {feedback.type === 'success' ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                  <span>{feedback.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmitLink} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Título do Link *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Planilha de Projeção de Metas"
                    value={formData.title}
                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    URL / Link de Acesso *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="Ex: https://drive.google.com/..."
                    value={formData.url}
                    onChange={e => setFormData(prev => ({ ...prev, url: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Categoria
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Ferramentas, Planilhas, Templates, Documentos"
                    value={formData.category}
                    onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Descrição (Opcional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Descreva para o aluno do que se trata este recurso..."
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Imagem de Capa (Opcional)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      placeholder="URL da imagem ou faça upload ao lado"
                      value={formData.image_url}
                      onChange={e => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
                      className="flex-1 bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                    <label className="cursor-pointer bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-center whitespace-nowrap transition-colors">
                      {uploadingImage ? 'Enviando...' : 'Upload'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploadingImage} />
                    </label>
                  </div>
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-white/10 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-mono uppercase text-white/60 hover:text-white transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-[var(--secondary)] hover:opacity-90 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-[var(--secondary)]/20 transition-all disabled:opacity-50"
                  >
                    {submitting ? 'Salvando...' : 'Salvar Link'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* MODAL PARA O ADMIN CRIAR / EDITAR FERRAMENTA INTERNA     */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isToolModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0b0e0c] border border-green-500/25 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative text-left my-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="text-green-400 shrink-0" size={20} />
                  {editingTool ? 'Editar Ferramenta Interna' : 'Nova Ferramenta Interna'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsToolModalOpen(false)}
                  className="p-1 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {toolFeedback && (
                <div className={`p-3 rounded-xl mb-4 text-xs flex items-center gap-2 ${
                  toolFeedback.type === 'success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {toolFeedback.type === 'success' ? <CheckCircle size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                  <span>{toolFeedback.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmitTool} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Título da Ferramenta *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Calculadora de Metas"
                    value={toolFormData.title}
                    onChange={e => setToolFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    URL ou Rota de Destino *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: https://... ou /tracker"
                    value={toolFormData.url}
                    onChange={e => setToolFormData(prev => ({ ...prev, url: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  />
                  <p className="text-[11px] text-white/40 mt-1">
                    Use links completos (https://...) para sistemas externos ou rotas internas (ex: /tracker).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Etiqueta (Badge)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: SISTEMA INTERNO"
                      value={toolFormData.badge}
                      onChange={e => setToolFormData(prev => ({ ...prev, badge: e.target.value }))}
                      className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-xs uppercase text-white focus:outline-none focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Ícone
                    </label>
                    <select
                      value={toolFormData.icon}
                      onChange={e => setToolFormData(prev => ({ ...prev, icon: e.target.value }))}
                      className="w-full bg-[#111613] border border-white/10 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-green-500 cursor-pointer"
                    >
                      {TOOL_ICON_OPTIONS.map(opt => (
                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Texto do Botão
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Acessar Ferramenta"
                    value={toolFormData.button_label}
                    onChange={e => setToolFormData(prev => ({ ...prev, button_label: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Descrição
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Descreva brevemente o objetivo desta ferramenta..."
                    value={toolFormData.description}
                    onChange={e => setToolFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full bg-[#111613] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-green-500"
                  />
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-mono uppercase text-white pt-1">
                  <input
                    type="checkbox"
                    checked={toolFormData.enabled}
                    onChange={e => setToolFormData(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="accent-green-500 w-4 h-4 rounded cursor-pointer"
                  />
                  <span>Exibir ferramenta para alunos</span>
                </label>

                <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-white/10 mt-6">
                  {editingTool ? (
                    confirmDeleteInModal ? (
                      <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-1.5">
                        <span className="text-xs text-red-400 font-mono">Confirmar exclusão?</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTool(editingTool.id)}
                          className="px-2.5 py-1 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded cursor-pointer"
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteInModal(false)}
                          className="px-2 py-1 text-xs text-white/60 hover:text-white cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteInModal(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-mono uppercase text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>Excluir Ferramenta</span>
                      </button>
                    )
                  ) : <div />}

                  <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setIsToolModalOpen(false)}
                      className="px-4 py-2 text-xs font-mono uppercase text-white/60 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submittingTool}
                      className="px-6 py-2.5 bg-gradient-to-r from-[#16a34a] to-[#22c55e] hover:opacity-90 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-green-500/20 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {submittingTool ? 'Salvando...' : 'Salvar Ferramenta'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

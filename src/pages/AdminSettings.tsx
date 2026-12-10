import { PLATFORM_LOGO, resolvePlatformLogo } from '../utils/branding';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Upload, 
  Image as ImageIcon, 
  CheckCircle, 
  AlertCircle, 
  Trash2, 
  Link2, 
  ExternalLink, 
  FolderSymlink,
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Eye,
  EyeOff,
  MessageCircle,
  Calculator,
  Table,
  ListTodo,
  Globe,
  Star,
  Zap,
  Video,
  FileText,
  BarChart3,
  Users,
  ShieldCheck,
  Sparkles,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type DashboardLink = {
  id: number;
  title: string;
  description: string;
  url: string;
  category: string;
  color_theme: string;
  image_url?: string;
  icon: string;
  order_index: number;
  enabled: boolean;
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

const COLOR_THEMES = [
  { id: 'green', name: 'Verde (WhatsApp)', bg: 'bg-[#25D366]/15', text: 'text-[#25D366]', border: 'border-[#25D366]/30', badge: 'bg-[#25D366]/10 text-[#25D366] border-[#25D366]/20' },
  { id: 'cyan', name: 'Ciano (Calculadora)', bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30', badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  { id: 'amber', name: 'Âmbar (Comercial)', bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  { id: 'blue', name: 'Verde Arco (Padrão)', bg: 'bg-[var(--secondary)]/15', text: 'text-[var(--secondary)]', border: 'border-[var(--secondary)]/30', badge: 'bg-[var(--secondary)]/10 text-[var(--secondary)] border-[var(--secondary)]/20' },
  { id: 'purple', name: 'Roxo (Biblioteca)', bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  { id: 'rose', name: 'Rosa (Destaque)', bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/30', badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
  { id: 'emerald', name: 'Esmeralda (Suporte)', bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
];

const ICON_OPTIONS = [
  { id: 'MessageCircle', label: 'WhatsApp / Chat' },
  { id: 'Calculator', label: 'Calculadora' },
  { id: 'Table', label: 'Planilha / Tabela' },
  { id: 'ListTodo', label: 'Lista de Tarefas' },
  { id: 'FolderSymlink', label: 'Biblioteca / Pasta' },
  { id: 'Globe', label: 'Site / Web' },
  { id: 'Star', label: 'Estrela / Destaque' },
  { id: 'Zap', label: 'Ação Rápida' },
  { id: 'Video', label: 'Vídeo / Aula' },
  { id: 'FileText', label: 'Documento' },
  { id: 'BarChart3', label: 'Gráfico / Métricas' },
  { id: 'Users', label: 'Comunidade' },
  { id: 'ShieldCheck', label: 'Segurança / Suporte' },
  { id: 'Sparkles', label: 'Destaque / IA' },
  { id: 'Link', label: 'Link Geral' },
];

export function AdminSettings() {
  const { token } = useAuth();
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [bannerMobileUrl, setBannerMobileUrl] = useState<string>('');
  const [bannerText, setBannerText] = useState<string>('Olá, {nome}. Continue sua jornada de aprendizado e aplique as melhores estratégias no seu negócio.');
  const [bannerLink, setBannerLink] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>(PLATFORM_LOGO);
  const [file, setFile] = useState<File | null>(null);
  const [mobileFile, setMobileFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mobilePreview, setMobilePreview] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [logoLoading, setLogoLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [logoMessage, setLogoMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // Dashboard Links Management State
  const [dashboardLinks, setDashboardLinks] = useState<DashboardLink[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [editingLink, setEditingLink] = useState<DashboardLink | null>(null);
  const [isCreatingLink, setIsCreatingLink] = useState(false);

  // Form state
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formCategory, setFormCategory] = useState('FERRAMENTA');
  const [formColorTheme, setFormColorTheme] = useState('blue');
  const [formIcon, setFormIcon] = useState('Link');
  const [formEnabled, setFormEnabled] = useState(true);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formCoverFile, setFormCoverFile] = useState<File | null>(null);
  const [formCoverPreview, setFormCoverPreview] = useState<string | null>(null);
  const [submittingLink, setSubmittingLink] = useState(false);

  // Internal Tools (Biblioteca) Management State
  const [internalTools, setInternalTools] = useState<InternalTool[]>([]);
  const [loadingInternalTools, setLoadingInternalTools] = useState(false);
  const [isInternalToolModalOpen, setIsInternalToolModalOpen] = useState(false);
  const [editingInternalTool, setEditingInternalTool] = useState<InternalTool | null>(null);
  const [toolTitle, setToolTitle] = useState('');
  const [toolDesc, setToolDesc] = useState('');
  const [toolUrl, setToolUrl] = useState('');
  const [toolBadge, setToolBadge] = useState('SISTEMA INTERNO');
  const [toolButtonLabel, setToolButtonLabel] = useState('Acessar Ferramenta');
  const [toolIcon, setToolIcon] = useState('Calculator');
  const [toolEnabled, setToolEnabled] = useState(true);
  const [submittingTool, setSubmittingTool] = useState(false);
  const [confirmDeleteToolId, setConfirmDeleteToolId] = useState<number | null>(null);
  const [toolModalError, setToolModalError] = useState<string | null>(null);

  const fetchDashboardLinks = async () => {
    setLoadingLinks(true);
    try {
      const res = await fetch('/api/admin/dashboard-links', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDashboardLinks(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Erro ao buscar links:', err);
    } finally {
      setLoadingLinks(false);
    }
  };

  const fetchInternalTools = async () => {
    setLoadingInternalTools(true);
    try {
      const res = await fetch('/api/admin/internal-tools', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInternalTools(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Erro ao buscar ferramentas internas:', err);
    } finally {
      setLoadingInternalTools(false);
    }
  };

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.banner_url !== undefined) setBannerUrl(data.banner_url);
        if (data.banner_mobile_url !== undefined) setBannerMobileUrl(data.banner_mobile_url);
        if (data.banner_text !== undefined) setBannerText(data.banner_text);
        if (data.banner_link !== undefined) setBannerLink(data.banner_link);
        setLogoUrl(resolvePlatformLogo(data.logo_url));
      })
      .catch(err => console.error(err));

    if (token) {
      fetchDashboardLinks();
      fetchInternalTools();
    }
  }, [token]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      if (selectedFile.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'A imagem deve ter no máximo 5MB.' });
        return;
      }
      
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setMessage(null);
    }
  };

  const handleMobileFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      if (selectedFile.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'A imagem deve ter no máximo 5MB.' });
        return;
      }
      
      setMobileFile(selectedFile);
      setMobilePreview(URL.createObjectURL(selectedFile));
      setMessage(null);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      if (selectedFile.size > 5 * 1024 * 1024) {
        setLogoMessage({ type: 'error', text: 'A imagem deve ter no máximo 5MB.' });
        return;
      }
      
      setLogoFile(selectedFile);
      setLogoPreview(URL.createObjectURL(selectedFile));
      setLogoMessage(null);
    }
  };

  const handleUpload = async (remove = false, removeMobile = false) => {
    setLoading(true);
    setMessage(null);

    const formData = new FormData();
    if (file) formData.append('banner', file);
    if (mobileFile) formData.append('banner_mobile', mobileFile);
    if (remove) formData.append('remove_banner', 'true');
    if (removeMobile) formData.append('remove_banner_mobile', 'true');
    formData.append('banner_text', bannerText);
    formData.append('banner_link', bannerLink);

    try {
      const res = await fetch('/api/admin/settings/banner', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        setBannerUrl(data.banner_url !== undefined ? data.banner_url : '');
        setBannerMobileUrl(data.banner_mobile_url !== undefined ? data.banner_mobile_url : '');
        setBannerText(data.banner_text !== undefined ? data.banner_text : '');
        setBannerLink(data.banner_link !== undefined ? data.banner_link : '');
        setFile(null);
        setMobileFile(null);
        setPreview(null);
        setMobilePreview(null);
        setMessage({ type: 'success', text: 'Banner atualizado com sucesso!' });
      } else {
        setMessage({ type: 'error', text: data.error || 'Erro ao enviar imagem.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Erro de conexão ao enviar imagem.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile) return;

    setLogoLoading(true);
    setLogoMessage(null);

    const formData = new FormData();
    formData.append('logo', logoFile);

    try {
      const res = await fetch('/api/admin/settings/logo', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        setLogoUrl(data.logo_url);
        setLogoFile(null);
        setLogoPreview(null);
        setLogoMessage({ type: 'success', text: 'Logo atualizada com sucesso!' });
      } else {
        setLogoMessage({ type: 'error', text: data.error || 'Erro ao enviar logo.' });
      }
    } catch (err) {
      setLogoMessage({ type: 'error', text: 'Erro de conexão ao enviar logo.' });
    } finally {
      setLogoLoading(false);
    }
  };

  // Link Handlers
  const handleToggleLink = async (link: DashboardLink) => {
    const updatedEnabled = !link.enabled;
    setDashboardLinks(prev => prev.map(l => l.id === link.id ? { ...l, enabled: updatedEnabled } : l));

    try {
      await fetch(`/api/admin/dashboard-links/${link.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: updatedEnabled })
      });
    } catch (err) {
      console.error(err);
      fetchDashboardLinks();
    }
  };

  const handleMoveLink = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= dashboardLinks.length) return;

    const updated = [...dashboardLinks];
    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, movedItem);

    setDashboardLinks(updated);

    try {
      const linkIds = updated.map(l => l.id);
      await fetch('/api/admin/dashboard-links/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ linkIds })
      });
    } catch (err) {
      console.error(err);
      fetchDashboardLinks();
    }
  };

  const handleDeleteLink = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este card de link do Dashboard?')) return;
    try {
      const res = await fetch(`/api/admin/dashboard-links/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setDashboardLinks(prev => prev.filter(l => l.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingLink(null);
    setFormTitle('');
    setFormDesc('');
    setFormUrl('');
    setFormCategory('FERRAMENTA');
    setFormColorTheme('blue');
    setFormIcon('Link');
    setFormEnabled(true);
    setFormImageUrl('');
    setFormCoverFile(null);
    setFormCoverPreview(null);
    setIsCreatingLink(true);
  };

  const handleOpenEditModal = (link: DashboardLink) => {
    setEditingLink(link);
    setFormTitle(link.title);
    setFormDesc(link.description || '');
    setFormUrl(link.url);
    setFormCategory(link.category || 'FERRAMENTA');
    setFormColorTheme(link.color_theme || 'blue');
    setFormIcon(link.icon || 'Link');
    setFormEnabled(link.enabled !== false);
    setFormImageUrl(link.image_url || '');
    setFormCoverFile(null);
    setFormCoverPreview(null);
    setIsCreatingLink(true);
  };

  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFormCoverFile(selectedFile);
      setFormCoverPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formUrl.trim()) return;

    setSubmittingLink(true);
    try {
      let finalImageUrl = formImageUrl;

      if (formCoverFile) {
        const formData = new FormData();
        formData.append('cover', formCoverFile);
        const uploadRes = await fetch('/api/admin/dashboard-links/upload-cover', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          if (uploadData.url) {
            finalImageUrl = uploadData.url;
          }
        }
      }

      const payload = {
        title: formTitle.trim(),
        description: formDesc.trim(),
        url: formUrl.trim(),
        category: formCategory.trim() || 'FERRAMENTA',
        color_theme: formColorTheme,
        icon: formIcon,
        enabled: formEnabled,
        image_url: finalImageUrl
      };

      if (editingLink) {
        const res = await fetch(`/api/admin/dashboard-links/${editingLink.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          setIsCreatingLink(false);
          setEditingLink(null);
          fetchDashboardLinks();
        }
      } else {
        const res = await fetch('/api/admin/dashboard-links', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          setIsCreatingLink(false);
          fetchDashboardLinks();
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingLink(false);
    }
  };

  const renderCardIcon = (iconName: string, size = 20) => {
    switch (iconName) {
      case 'MessageCircle': return <MessageCircle size={size} />;
      case 'Calculator': return <Calculator size={size} />;
      case 'Table': return <Table size={size} />;
      case 'ListTodo': return <ListTodo size={size} />;
      case 'FolderSymlink': return <FolderSymlink size={size} />;
      case 'Globe': return <Globe size={size} />;
      case 'Star': return <Star size={size} />;
      case 'Zap': return <Zap size={size} />;
      case 'Video': return <Video size={size} />;
      case 'FileText': return <FileText size={size} />;
      case 'BarChart3': return <BarChart3 size={size} />;
      case 'Users': return <Users size={size} />;
      case 'ShieldCheck': return <ShieldCheck size={size} />;
      case 'Sparkles': return <Sparkles size={size} />;
      default: return <ExternalLink size={size} />;
    }
  };

  // Internal Tools Handlers
  const handleToggleInternalTool = async (tool: InternalTool) => {
    const updatedEnabled = !tool.enabled;
    setInternalTools(prev => prev.map(t => t.id === tool.id ? { ...t, enabled: updatedEnabled } : t));

    try {
      await fetch(`/api/admin/internal-tools/${tool.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: updatedEnabled })
      });
    } catch (err) {
      console.error(err);
      fetchInternalTools();
    }
  };

  const handleMoveInternalTool = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= internalTools.length) return;

    const updated = [...internalTools];
    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, movedItem);

    setInternalTools(updated);

    try {
      const toolIds = updated.map(t => t.id);
      await fetch('/api/admin/internal-tools/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ toolIds })
      });
    } catch (err) {
      console.error(err);
      fetchInternalTools();
    }
  };

  const handleDeleteInternalTool = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/internal-tools/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setConfirmDeleteToolId(null);
        setInternalTools(prev => prev.filter(t => t.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenCreateInternalToolModal = () => {
    setEditingInternalTool(null);
    setToolTitle('');
    setToolDesc('');
    setToolUrl('');
    setToolBadge('SISTEMA INTERNO');
    setToolButtonLabel('Acessar Ferramenta');
    setToolIcon('Calculator');
    setToolEnabled(true);
    setToolModalError(null);
    setIsInternalToolModalOpen(true);
  };

  const handleOpenEditInternalToolModal = (tool: InternalTool) => {
    setEditingInternalTool(tool);
    setToolTitle(tool.title);
    setToolDesc(tool.description || '');
    setToolUrl(tool.url);
    setToolBadge(tool.badge || 'SISTEMA INTERNO');
    setToolButtonLabel(tool.button_label || 'Acessar Ferramenta');
    setToolIcon(tool.icon || 'Calculator');
    setToolEnabled(tool.enabled !== false);
    setToolModalError(null);
    setIsInternalToolModalOpen(true);
  };

  const handleSaveInternalTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolTitle.trim() || !toolUrl.trim()) {
      setToolModalError('Preencha o título e a URL/rota de destino.');
      return;
    }

    setSubmittingTool(true);
    setToolModalError(null);
    try {
      const payload = {
        title: toolTitle.trim(),
        description: toolDesc.trim(),
        url: toolUrl.trim(),
        badge: toolBadge.trim() || 'SISTEMA INTERNO',
        button_label: toolButtonLabel.trim() || 'Acessar Ferramenta',
        icon: toolIcon,
        enabled: toolEnabled,
      };

      const endpoint = editingInternalTool
        ? `/api/admin/internal-tools/${editingInternalTool.id}`
        : '/api/admin/internal-tools';
      const method = editingInternalTool ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsInternalToolModalOpen(false);
        setEditingInternalTool(null);
        fetchInternalTools();
      } else {
        const errData = await res.json().catch(() => ({}));
        setToolModalError(errData.error || 'Erro ao salvar ferramenta interna.');
      }
    } catch (err) {
      console.error(err);
      setToolModalError('Erro de conexão ao salvar ferramenta interna.');
    } finally {
      setSubmittingTool(false);
    }
  };

  const getThemeConfig = (themeId: string) => {
    return COLOR_THEMES.find(t => t.id === themeId) || COLOR_THEMES[3]; // default blue
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Configurações</h1>
        <p className="text-sm sm:text-base text-[var(--muted-foreground)]">Gerencie a aparência e as configurações globais da plataforma.</p>
      </div>

      {/* LOGO SECTION */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-sm">
        <h2 className="text-lg sm:text-xl font-semibold mb-4 flex items-center gap-2">
          <ImageIcon className="text-[var(--secondary)] shrink-0" />
          Logo da Plataforma
        </h2>
        
        <p className="text-sm text-[var(--muted-foreground)] mb-6">
          Esta imagem aparece no menu lateral e na tela de login. 
          <br/>
          <strong>Recomendações:</strong> Formato PNG com fundo transparente, peso máximo de 5MB.
        </p>

        {logoMessage && (
          <div className={`p-4 rounded-xl mb-6 text-sm flex items-center gap-2 ${
            logoMessage.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }`}>
            {logoMessage.type === 'success' ? <CheckCircle size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
            <span>{logoMessage.text}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
          <div className="relative w-full sm:w-48 h-24 sm:h-20 rounded-xl border border-[var(--border)] overflow-hidden bg-[#000000] p-4 flex items-center justify-center">
            {logoPreview || logoUrl ? (
              <img 
                src={logoPreview || logoUrl} 
                alt="Logo Preview" 
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <span className="text-xs text-[var(--muted-foreground)] font-mono">Sem Logo</span>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <label className="cursor-pointer bg-[var(--background)] hover:bg-[var(--border)] text-[var(--foreground)] px-4 py-2 rounded-xl border border-[var(--border)] font-medium text-sm transition-colors inline-flex items-center gap-2">
              <Upload size={16} />
              <span>Selecionar Nova Logo</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
            </label>

            {logoFile && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleLogoUpload}
                  disabled={logoLoading}
                  className="px-4 py-2 bg-[var(--secondary)] text-white rounded-xl text-sm font-medium hover:opacity-90 transition-all shadow-md shadow-[var(--secondary)]/20 disabled:opacity-50"
                >
                  {logoLoading ? 'Salvando...' : 'Confirmar Envio da Logo'}
                </button>
                <button
                  onClick={() => { setLogoFile(null); setLogoPreview(null); }}
                  className="px-3 py-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BANNER SECTION */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
        <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2">
          <ImageIcon className="text-[var(--secondary)] shrink-0" />
          Banner de Boas-Vindas (Dashboard)
        </h2>

        {message && (
          <div className={`p-4 rounded-xl text-sm flex items-center gap-2 ${
            message.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }`}>
            {message.type === 'success' ? <CheckCircle size={18} className="shrink-0" /> : <AlertCircle size={18} className="shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-[var(--muted-foreground)] mb-2">
              Texto do Banner (Use &#123;nome&#125; para o nome do aluno)
            </label>
            <input
              type="text"
              value={bannerText}
              onChange={e => setBannerText(e.target.value)}
              placeholder="Ex: Olá, {nome}. Continue sua jornada..."
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--secondary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-[var(--muted-foreground)] mb-2">
              Link de Destino do Banner (Opcional)
            </label>
            <input
              type="text"
              value={bannerLink}
              onChange={e => setBannerLink(e.target.value)}
              placeholder="Ex: https://... ou /course/1"
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--secondary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--muted-foreground)] mb-2">
                Banner Desktop (Recomendado: 1200x300)
              </label>
              <div className="relative min-h-[110px] aspect-[4/1] rounded-xl border-2 border-dashed border-[var(--border)] overflow-hidden bg-[var(--background)] flex items-center justify-center group">
                {preview || bannerUrl ? (
                  <>
                    <img 
                      src={preview || bannerUrl} 
                      alt="Banner Desktop" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 sm:bg-black/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <label className="cursor-pointer bg-[var(--secondary)] text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:opacity-90">
                        <Upload size={14} /> Alterar
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                      </label>
                      <button 
                        onClick={() => handleUpload(true, false)}
                        className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:bg-red-600"
                      >
                        <Trash2 size={14} /> Remover
                      </button>
                    </div>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors p-4 text-center">
                    <Upload size={24} className="mb-2" />
                    <span className="font-medium text-xs">Upload Banner Desktop</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                  </label>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-[var(--muted-foreground)] mb-2">
                Banner Mobile (Recomendado: 465x400)
              </label>
              <div className="relative min-h-[110px] aspect-[4/1] md:aspect-auto md:h-24 rounded-xl border-2 border-dashed border-[var(--border)] overflow-hidden bg-[var(--background)] flex items-center justify-center group">
                {mobilePreview || bannerMobileUrl ? (
                  <>
                    <img 
                      src={mobilePreview || bannerMobileUrl} 
                      alt="Banner Mobile" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 sm:bg-black/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <label className="cursor-pointer bg-[var(--secondary)] text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:opacity-90">
                        <Upload size={14} /> Alterar
                        <input type="file" accept="image/*" className="hidden" onChange={handleMobileFileChange} />
                      </label>
                      <button 
                        onClick={() => handleUpload(false, true)}
                        className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:bg-red-600"
                      >
                        <Trash2 size={14} /> Remover
                      </button>
                    </div>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors p-4 text-center">
                    <Upload size={24} className="mb-2" />
                    <span className="font-medium text-xs">Upload Banner Mobile</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleMobileFileChange} />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-4 pt-4 border-t border-[var(--border)]">
            {(file || mobileFile) && (
              <button 
                onClick={() => { setFile(null); setPreview(null); setMobileFile(null); setMobilePreview(null); }}
                className="px-4 py-2 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                disabled={loading}
              >
                Cancelar Imagem
              </button>
            )}
            <button 
              onClick={() => handleUpload(false, false)}
              disabled={loading}
              className="px-6 py-2.5 sm:py-2 bg-[var(--secondary)] text-white rounded-xl font-medium hover:opacity-90 transition-all shadow-md shadow-[var(--secondary)]/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Salvando...' : 'Salvar Banner'}
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* FULL DASHBOARD LINKS & TOOLS MANAGER                     */}
      {/* ======================================================== */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2">
              <FolderSymlink className="text-[var(--secondary)] shrink-0" />
              Sessão "Links Importantes & Ferramentas" (Dashboard)
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Crie, edite, reordene e altere todos os cards de links e ferramentas exibidos no Dashboard do aluno.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-[var(--secondary)] hover:opacity-90 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-[var(--secondary)]/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer w-full sm:w-auto"
          >
            <Plus size={16} />
            <span>Criar Novo Card</span>
          </button>
        </div>

        {/* Links Cards Grid / List */}
        <div className="space-y-4">
          {loadingLinks ? (
            <div className="p-8 text-center text-xs font-mono text-[var(--muted-foreground)]">
              Carregando links do dashboard...
            </div>
          ) : dashboardLinks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboardLinks.map((link, idx) => {
                const theme = getThemeConfig(link.color_theme);
                return (
                  <motion.div
                    key={link.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`relative rounded-2xl border ${theme.border} bg-[#0b0e0c] p-4 sm:p-5 space-y-4 shadow-lg transition-all flex flex-col justify-between ${
                      !link.enabled ? 'opacity-50 grayscale-[40%]' : ''
                    }`}
                  >
                    {/* Top Row: Category, Icon, Reorder, Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${theme.bg} border ${theme.border} flex items-center justify-center ${theme.text} shrink-0`}>
                          {renderCardIcon(link.icon, 20)}
                        </div>
                        <span className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded border truncate ${theme.badge}`}>
                          {link.category || 'FERRAMENTA'}
                        </span>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1 ml-auto">
                        {/* Reorder Buttons */}
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveLink(idx, 'up')}
                          className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          title="Mover para cima"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === dashboardLinks.length - 1}
                          onClick={() => handleMoveLink(idx, 'down')}
                          className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          title="Mover para baixo"
                        >
                          <ArrowDown size={15} />
                        </button>

                        <div className="h-4 w-[1px] bg-white/10 mx-1" />

                        {/* Visibility Toggle */}
                        <button
                          type="button"
                          onClick={() => handleToggleLink(link)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            link.enabled
                              ? 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                              : 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                          }`}
                          title={link.enabled ? 'Exibido no Dashboard (Clique para ocultar)' : 'Oculto do Dashboard (Clique para exibir)'}
                        >
                          {link.enabled ? <Eye size={15} /> : <EyeOff size={15} />}
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(link)}
                          className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                          title="Editar Card"
                        >
                          <Edit2 size={15} />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteLink(link.id)}
                          className="p-1.5 text-white/50 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                          title="Excluir Card"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-extrabold text-white text-base truncate">
                          {link.title}
                        </h3>
                        <span className="text-[10px] font-mono text-white/40 truncate max-w-[150px]">
                          {link.url}
                        </span>
                      </div>
                      <p className="text-xs text-white/60 leading-relaxed line-clamp-2">
                        {link.description || 'Sem descrição informada.'}
                      </p>
                    </div>

                    {/* Cover Preview if present */}
                    {link.image_url && (
                      <div className="aspect-video w-full rounded-xl overflow-hidden bg-black/40 border border-white/10">
                        <img src={link.image_url} alt="Cover" className="w-full h-full object-cover" />
                      </div>
                    )}

                    {/* Footer Status */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono text-white/50">
                      <span>Ordem: #{link.order_index}</span>
                      <span>{link.enabled ? '● Ativo no Dashboard' : '○ Oculto'}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-[#0b0e0c] border border-white/10 text-white/40 text-xs font-mono space-y-2">
              <p>Nenhum card de link cadastrado no momento.</p>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="text-[var(--secondary)] font-bold hover:underline cursor-pointer"
              >
                Clique aqui para criar o primeiro card!
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* INTERNAL TOOLS (SISTEMAS INTERNOS - BIBLIOTECA) MANAGER  */}
      {/* ======================================================== */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2">
              <Sparkles className="text-[var(--secondary)] shrink-0" />
              Ferramentas Principais / Sistemas Internos (Biblioteca)
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Crie, edite, reordene, oculte ou exclua os sistemas internos exibidos no topo da página Biblioteca.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreateInternalToolModal}
            className="px-4 py-2.5 bg-[var(--secondary)] hover:opacity-90 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-[var(--secondary)]/20 flex items-center justify-center gap-2 shrink-0 cursor-pointer w-full sm:w-auto"
          >
            <Plus size={16} />
            <span>Nova Ferramenta Interna</span>
          </button>
        </div>

        <div className="space-y-4">
          {loadingInternalTools ? (
            <div className="p-8 text-center text-xs font-mono text-[var(--muted-foreground)]">
              Carregando ferramentas internas...
            </div>
          ) : internalTools.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {internalTools.map((tool, idx) => {
                const isConfirmingDelete = confirmDeleteToolId === tool.id;
                return (
                  <motion.div
                    key={tool.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`relative rounded-2xl border border-green-500/30 bg-[#0b0e0c] p-4 sm:p-5 space-y-4 shadow-lg transition-all flex flex-col justify-between ${
                      !tool.enabled ? 'opacity-50 grayscale-[40%]' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/30 flex items-center justify-center text-green-400 shrink-0">
                          {renderCardIcon(tool.icon, 20)}
                        </div>
                        <span className="text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded border truncate bg-green-500/10 text-green-400 border-green-500/20">
                          {tool.badge || 'SISTEMA INTERNO'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 ml-auto">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1">
                            <span className="text-[10px] font-mono text-red-400 uppercase">Excluir?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteInternalTool(tool.id)}
                              className="px-2 py-0.5 bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold uppercase rounded cursor-pointer"
                            >
                              Sim
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteToolId(null)}
                              className="px-1.5 py-0.5 text-[10px] text-white/60 hover:text-white cursor-pointer"
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveInternalTool(idx, 'up')}
                              className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                              title="Mover para cima"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === internalTools.length - 1}
                              onClick={() => handleMoveInternalTool(idx, 'down')}
                              className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                              title="Mover para baixo"
                            >
                              <ArrowDown size={15} />
                            </button>

                            <div className="h-4 w-[1px] bg-white/10 mx-1" />

                            <button
                              type="button"
                              onClick={() => handleToggleInternalTool(tool)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                tool.enabled
                                  ? 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                                  : 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                              }`}
                              title={tool.enabled ? 'Exibida na Biblioteca (Clique para ocultar)' : 'Oculta da Biblioteca (Clique para exibir)'}
                            >
                              {tool.enabled ? <Eye size={15} /> : <EyeOff size={15} />}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditInternalToolModal(tool)}
                              className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                              title="Editar Ferramenta Interna"
                            >
                              <Edit2 size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setConfirmDeleteToolId(tool.id)}
                              className="p-1.5 text-white/50 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                              title="Excluir Ferramenta Interna"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-extrabold text-white text-base truncate">
                          {tool.title}
                        </h3>
                        <span className="text-[10px] font-mono text-white/40 truncate max-w-[160px]">
                          {tool.url}
                        </span>
                      </div>
                      <p className="text-xs text-white/60 leading-relaxed line-clamp-2">
                        {tool.description || 'Sem descrição informada.'}
                      </p>
                      <p className="text-[10px] font-mono text-green-400/80">
                        Botão: "{tool.button_label || 'Acessar Ferramenta'}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] font-mono text-white/50">
                      <span>Ordem: #{tool.order_index}</span>
                      <span>{tool.enabled ? '● Ativa na Biblioteca' : '○ Oculta'}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-[#0b0e0c] border border-white/10 text-white/40 text-xs font-mono space-y-2">
              <p>Nenhuma ferramenta interna cadastrada no momento.</p>
              <button
                type="button"
                onClick={handleOpenCreateInternalToolModal}
                className="text-[var(--secondary)] font-bold hover:underline cursor-pointer"
              >
                Clique aqui para criar a primeira ferramenta interna!
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT LINK MODAL */}
      <AnimatePresence>
        {isCreatingLink && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0b0e0c] border border-white/10 rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-2xl relative text-left space-y-5 sm:space-y-6 my-4 sm:my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <FolderSymlink className="text-[var(--secondary)] shrink-0" size={20} />
                  {editingLink ? 'Editar Card de Link' : 'Criar Novo Card de Link'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreatingLink(false)}
                  className="p-1 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveLink} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Título do Card *
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={e => setFormTitle(e.target.value)}
                      placeholder="Ex: Grupo do WhatsApp"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      URL de Destino ao Clicar *
                    </label>
                    <input
                      type="text"
                      required
                      value={formUrl}
                      onChange={e => setFormUrl(e.target.value)}
                      placeholder="Ex: https://chat.whatsapp.com/... ou /tracker"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Badge / Categoria
                    </label>
                    <input
                      type="text"
                      value={formCategory}
                      onChange={e => setFormCategory(e.target.value)}
                      placeholder="Ex: COMUNIDADE"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white uppercase focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Tema de Cor
                    </label>
                    <select
                      value={formColorTheme}
                      onChange={e => setFormColorTheme(e.target.value)}
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--secondary)] cursor-pointer"
                    >
                      {COLOR_THEMES.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Ícone
                    </label>
                    <select
                      value={formIcon}
                      onChange={e => setFormIcon(e.target.value)}
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--secondary)] cursor-pointer"
                    >
                      {ICON_OPTIONS.map(i => (
                        <option key={i.id} value={i.id}>{i.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Descrição do Card
                  </label>
                  <textarea
                    rows={2}
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    placeholder="Ex: Comunidade VIP de alunos e suporte exclusivo do consultor"
                    className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                {/* Cover Image Upload / URL */}
                <div className="space-y-2">
                  <label className="block text-xs font-mono uppercase text-white/70">
                    Capa / Imagem do Card (Opcional)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-center">
                    <div>
                      <input
                        type="text"
                        value={formImageUrl}
                        onChange={e => {
                          setFormImageUrl(e.target.value);
                          setFormCoverFile(null);
                          setFormCoverPreview(null);
                        }}
                        placeholder="URL da imagem (http...)"
                        className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--secondary)]"
                      />
                    </div>
                    <div>
                      <label className="cursor-pointer bg-[#111613] hover:bg-white/10 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-white flex items-center justify-center gap-2">
                        <Upload size={14} />
                        <span>Fazer Upload de Foto</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleCoverFileChange} />
                      </label>
                    </div>
                  </div>

                  {(formCoverPreview || formImageUrl) && (
                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 relative mt-2 bg-black/40">
                      <img src={formCoverPreview || formImageUrl} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setFormImageUrl('');
                          setFormCoverFile(null);
                          setFormCoverPreview(null);
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-black/80 text-white hover:text-red-400 rounded-lg text-xs cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-mono uppercase text-white">
                    <input
                      type="checkbox"
                      checked={formEnabled}
                      onChange={e => setFormEnabled(e.target.checked)}
                      className="accent-[var(--secondary)] w-4 h-4 rounded cursor-pointer"
                    />
                    <span>Exibir Card no Dashboard</span>
                  </label>
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-white/10 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsCreatingLink(false)}
                    className="px-4 py-2 text-xs font-mono uppercase text-white/60 hover:text-white transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submittingLink}
                    className="px-6 py-2.5 bg-[var(--secondary)] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-[var(--secondary)]/20 transition-all hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {submittingLink ? 'Salvando...' : 'Salvar Card'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE / EDIT INTERNAL TOOL MODAL */}
      <AnimatePresence>
        {isInternalToolModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0b0e0c] border border-white/10 rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-2xl relative text-left space-y-5 sm:space-y-6 my-4 sm:my-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <Sparkles className="text-[var(--secondary)] shrink-0" size={20} />
                  {editingInternalTool ? 'Editar Ferramenta Interna' : 'Nova Ferramenta Interna'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsInternalToolModalOpen(false)}
                  className="p-1 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {toolModalError && (
                <div className="p-3 rounded-xl text-xs flex items-center gap-2 bg-red-500/10 text-red-400 border border-red-500/20">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{toolModalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveInternalTool} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Título da Ferramenta *
                    </label>
                    <input
                      type="text"
                      required
                      value={toolTitle}
                      onChange={e => setToolTitle(e.target.value)}
                      placeholder="Ex: Calculadora de Metas"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      URL ou Rota de Destino *
                    </label>
                    <input
                      type="text"
                      required
                      value={toolUrl}
                      onChange={e => setToolUrl(e.target.value)}
                      placeholder="Ex: https://... ou /tracker"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Etiqueta (Badge)
                    </label>
                    <input
                      type="text"
                      value={toolBadge}
                      onChange={e => setToolBadge(e.target.value)}
                      placeholder="Ex: SISTEMA INTERNO"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white uppercase focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Texto do Botão
                    </label>
                    <input
                      type="text"
                      value={toolButtonLabel}
                      onChange={e => setToolButtonLabel(e.target.value)}
                      placeholder="Ex: Acessar Ferramenta"
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--secondary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                      Ícone
                    </label>
                    <select
                      value={toolIcon}
                      onChange={e => setToolIcon(e.target.value)}
                      className="w-full bg-[#111613] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--secondary)] cursor-pointer"
                    >
                      {ICON_OPTIONS.map(i => (
                        <option key={i.id} value={i.id}>{i.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-white/70 mb-1">
                    Descrição
                  </label>
                  <textarea
                    rows={3}
                    value={toolDesc}
                    onChange={e => setToolDesc(e.target.value)}
                    placeholder="Ex: Calculadora completa para planejar faturamento e projeções do consultor."
                    className="w-full bg-[#111613] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--secondary)]"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-mono uppercase text-white">
                    <input
                      type="checkbox"
                      checked={toolEnabled}
                      onChange={e => setToolEnabled(e.target.checked)}
                      className="accent-[var(--secondary)] w-4 h-4 rounded cursor-pointer"
                    />
                    <span>Exibir Ferramenta na Biblioteca</span>
                  </label>
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 border-t border-white/10 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsInternalToolModalOpen(false)}
                    className="px-4 py-2 text-xs font-mono uppercase text-white/60 hover:text-white transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTool}
                    className="px-6 py-2.5 bg-[var(--secondary)] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-[var(--secondary)]/20 transition-all hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {submittingTool ? 'Salvando...' : 'Salvar Ferramenta'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

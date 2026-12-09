import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ChevronLeft, PlayCircle, FileText, CheckCircle2, ExternalLink, Star, MessageSquare, Send, X, Heart, CornerDownRight } from 'lucide-react';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { motion, AnimatePresence } from 'motion/react';

type Lesson = {
  id: number;
  title: string;
  video_url: string;
  content: string;
  file_url?: string;
  is_completed?: boolean;
  duration?: number;
};

type Module = {
  id: number;
  title: string;
  lessons: Lesson[];
  image_url?: string;
};

type CourseDetail = {
  id: number;
  title: string;
  description: string;
  modules: Module[];
  total_lessons: number;
  completed_lessons: number;
};

type CommentType = {
  id: number;
  content: string;
  created_at: string;
  user_name: string;
  user_role?: string;
  parent_id?: number | null;
  likes_count: number;
  user_liked: boolean;
};

const formatVideoUrl = (url: string) => {
  if (!url) return '';
  url = url.trim();
  
  // Se o usuário colou um iframe inteiro (ex: <iframe src="..."></iframe>)
  const iframeMatch = url.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (iframeMatch && iframeMatch[1]) {
    url = iframeMatch[1];
  }

  // YouTube (suporta watch?v=, youtu.be/, embed/, shorts/, live/)
  const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/|live\/)|youtu\.be\/)([^"&?\/\s]{11})/);
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  
  // Vimeo (suporta links normais, links de gerenciar e links com hash de privacidade: vimeo.com/123456789/abcdef1234)
  const vimeoMatch = url.match(/(?:vimeo\.com\/(?:manage\/videos\/)?|player\.vimeo\.com\/video\/)([0-9]+)(?:\/([a-zA-Z0-9]+))?/);
  if (vimeoMatch && vimeoMatch[1]) {
    let vimeoUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    // Se tiver hash na URL original (vimeo.com/id/hash)
    if (vimeoMatch[2] && !url.includes('?h=')) {
      vimeoUrl += `?h=${vimeoMatch[2]}`;
    } else if (url.includes('h=')) {
      // Se já tiver o query param
      const hashMatch = url.match(/[?&]h=([a-zA-Z0-9]+)/);
      if (hashMatch && hashMatch[1]) {
        vimeoUrl += `?h=${hashMatch[1]}`;
      }
    }
    return vimeoUrl;
  }
  
  return url;
};

const renderTextWithLinks = (text: string) => {
  if (!text) return null;
  // Regex parsing standard URLs starting with http or https or www.
  const urlRegex = /(https?:\/\/[^\s\n\r"']+)/g;
  const parts = text.split(urlRegex);
  
  return parts.map((part, index) => {
    if (part.match(urlRegex)) {
      return (
        <a 
          key={index} 
          href={part} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-[var(--secondary)] hover:underline break-all font-medium inline-flex items-center gap-1"
        >
          {part}
          <ExternalLink size={12} className="inline opacity-80 shrink-0" />
        </a>
      );
    }
    return part;
  });
};

const getModuleImage = (title: string, index: number) => {
  const normalized = title.toLowerCase();
  
  if (normalized.includes('comece') || normalized.includes('boas') || normalized.includes('introdu') || normalized.includes('primeir')) {
    return 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'; // Premium abstract cyberpunk purple/cyan wave
  }
  if (normalized.includes('venda') || normalized.includes('comercial') || normalized.includes('estrutura') || normalized.includes('funil')) {
    return 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80'; // Black and gold dynamic network lines
  }
  if (normalized.includes('capt') || normalized.includes('tráfego') || normalized.includes('lead') || normalized.includes('mecanismo') || normalized.includes('maquina')) {
    return 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80'; // Cyber connection glowing matrix
  }
  if (normalized.includes('encerra') || normalized.includes('fim') || normalized.includes('bonus') || normalized.includes('bônus') || normalized.includes('concl') || normalized.includes('final')) {
    return 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=600&q=80'; // Cyberpunk neon portal finish
  }

  // Seeding high-contrast beautiful tech patterns based on index for professional feel out of the box
  const sampleImages = [
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80',
  ];

  if (index < sampleImages.length) {
    return sampleImages[index];
  }

  // Exactly like the screenshot: 3rd and 4th cards render as grey placeholders
  return null;
};

export function ClientCourse() {
  const { id } = useParams();
  const { token } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isToggling, setIsToggling] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Rating and Commentary States
  const [userRating, setUserRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);

  // Nested Replies states
  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  // Security Overlays

  // Salva no localStorage quando muda de aula
  useEffect(() => {
    if (course && activeLesson) {
      localStorage.setItem(`arco_last_watched_lesson_${course.id}`, JSON.stringify(activeLesson));
    }
  }, [activeLesson, course?.id]);

  // Timer de 120 segundos para marcar aula como concluída automaticamente
  useEffect(() => {
    if (!activeLesson || activeLesson.is_completed) return;

    const timer = setTimeout(() => {
      toggleCompletion(true);
    }, 120000); // 120 segundos

    return () => {
      clearTimeout(timer);
    };
  }, [activeLesson?.id, activeLesson?.is_completed, token]);

  const getLastWatchedOrCreate = () => {
    if (!course) return null;
    
    // Tenta obter do localStorage
    const stored = localStorage.getItem(`arco_last_watched_lesson_${course.id}`);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        for (const m of course.modules) {
          const found = m.lessons?.find(l => l.id === parsed.id);
          if (found) return found;
        }
      } catch (e) {
        console.error(e);
      }
    }
    
    // Fallback: primeira aula incompleta
    for (const m of course.modules) {
      const incomplete = m.lessons?.find(l => !l.is_completed);
      if (incomplete) return incomplete;
    }
    
    // Segundo fallback: primeira aula geral
    if (course.modules.length > 0 && course.modules[0].lessons?.length > 0) {
      return course.modules[0].lessons[0];
    }
    
    return null;
  };

  const toggleCompletion = async (isAuto = false) => {
    if (!activeLesson || isToggling) return;
    setIsToggling(true);
    try {
      const res = await fetch(`/api/client/lessons/${activeLesson.id}/toggle`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      
      setCourse(prev => {
        if (!prev) return prev;
        const newModules = prev.modules.map(m => ({
          ...m,
          lessons: m.lessons?.map(l => l.id === activeLesson.id ? { ...l, is_completed: data.completed } : l) || []
        }));
        
        let comp = 0;
        newModules.forEach(m => comp += m.lessons?.filter(l => l.is_completed).length || 0);

        return { ...prev, modules: newModules, completed_lessons: comp };
      });
      
      setActiveLesson(prev => prev ? { ...prev, is_completed: data.completed } : null);

      if (data.completed) {
        setToastMessage(isAuto ? 'Aula concluída automaticamente! 🎉' : 'Aula concluída! 🎉');
        setShowToast(true);
        // Clear and restart timer
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsToggling(false);
    }
  };

  useEffect(() => {
    fetch(`/api/client/courses/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Acesso negado ou curso não encontrado');
        return res.json();
      })
      .then(data => {
        setCourse(data);
        // Resuming from stored last watched lesson, or defaulting to first incomplete lesson
        let foundLesson = null;
        const stored = localStorage.getItem(`arco_last_watched_lesson_${data.id}`);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            for (const m of data.modules) {
              const found = m.lessons?.find(l => l.id === parsed.id);
              if (found) {
                foundLesson = found;
                break;
              }
            }
          } catch (e) {
            console.error(e);
          }
        }
        
        if (!foundLesson) {
          // First incomplete lesson fallback
          for (const m of data.modules) {
            const incomplete = m.lessons?.find(l => !l.is_completed);
            if (incomplete) {
              foundLesson = incomplete;
              break;
            }
          }
        }
        
        if (!foundLesson && data.modules?.length > 0 && data.modules[0].lessons?.length > 0) {
          foundLesson = data.modules[0].lessons[0];
        }
        
        if (foundLesson) {
          setActiveLesson(foundLesson);
        }
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id, token]);

  // Carrega avaliação e comentários quando muda de aula
  useEffect(() => {
    if (!activeLesson) return;

    // Reset general state
    setUserRating(0);
    setHoverRating(null);
    setComments([]);
    setNewComment('');
    setShowRatingModal(false);

    let isSubscribed = true;

    // Carregar avaliação atual
    fetch(`/api/client/lessons/${activeLesson.id}/rating`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (!isSubscribed) return;
        setUserRating(data.rating || 0);
        
        // Se ainda não foi avaliado, inicia o timer de 30 segundos para o Pop-up
        if (!data.rating || data.rating === 0) {
          const timer = setTimeout(() => {
            if (isSubscribed) {
              setShowRatingModal(true);
            }
          }, 30000); // 30 segundos
          return timer;
        }
      })
      .catch(err => console.error('Erro ao buscar avaliação:', err));

    // Carregar comentários
    fetch(`/api/client/lessons/${activeLesson.id}/comments`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (!isSubscribed) return;
        if (Array.isArray(data)) {
          setComments(data);
        }
      })
      .catch(err => console.error('Erro ao buscar comentários:', err));

    return () => {
      isSubscribed = false;
    };
  }, [activeLesson?.id, token]);

  const submitRating = async (ratingValue: number) => {
    if (!activeLesson) return;
    try {
      const res = await fetch(`/api/client/lessons/${activeLesson.id}/rating`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rating: ratingValue })
      });
      if (res.ok) {
        setUserRating(ratingValue);
        setToastMessage('Avaliação enviada com sucesso! ⭐');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
        setShowRatingModal(false); // Fecha o modal caso esteja aberto
      }
    } catch (err) {
      console.error(err);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !newComment.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/client/lessons/${activeLesson.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: newComment.trim() })
      });
      if (res.ok) {
        const addedComment = await res.json();
        setComments(prev => [addedComment, ...prev]);
        setNewComment('');
        setToastMessage('Comentário enviado! 💬');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const toggleLikeComment = async (commentId: number) => {
    try {
      const res = await fetch(`/api/client/comments/${commentId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return { ...c, user_liked: data.liked, likes_count: data.likes_count };
          }
          return c;
        }));
      }
    } catch (err) {
      console.error('Erro ao curtir comentário:', err);
    }
  };

  const submitReply = async (e: React.FormEvent, parentId: number) => {
    e.preventDefault();
    if (!activeLesson || !replyContent.trim() || submittingReply) return;
    setSubmittingReply(true);
    try {
      const res = await fetch(`/api/client/lessons/${activeLesson.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ content: replyContent.trim(), parent_id: parentId })
      });
      if (res.ok) {
        const addedReply = await res.json();
        setComments(prev => [...prev, addedReply]);
        setReplyContent('');
        setReplyingToId(null);
        setToastMessage('Resposta enviada! 💬');
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReply(false);
    }
  };

  if (loading) return <div className="p-12 text-center">Carregando curso...</div>;
  if (error) return <div className="p-12 text-center text-red-500">{error}</div>;
  if (!course) return null;

  return (
    <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] pb-20 lg:pb-0">
      {/* Área Principal (Vídeo e Conteúdo) */}
      <div className="flex-1 min-w-0 flex flex-col lg:border-r border-[var(--border)]">
        {/* Header do Curso */}
        <div className="p-3.5 sm:p-4 md:p-6 border-b border-[var(--border)] flex items-center gap-3 sm:gap-4">
          <Link 
            to="/dashboard" 
            className="p-2 -ml-1 sm:ml-0 hover:bg-[var(--muted)] rounded-full transition-colors cursor-pointer shrink-0"
            title="Voltar para o Painel"
          >
            <ChevronLeft size={24} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold truncate">{course.title}</h1>
            <p className="text-xs sm:text-sm text-[var(--muted-foreground)] truncate">{activeLesson?.title}</p>
          </div>
        </div>

        {/* Player de Vídeo */}
        <div className="bg-black w-full aspect-video relative">
          {activeLesson?.video_url ? (
            activeLesson.video_url.includes('youtube.com') || activeLesson.video_url.includes('youtu.be') ? (
              <YouTubePlayer 
                key={activeLesson.id} 
                url={activeLesson.video_url} 
                onComplete={() => {
                  if (activeLesson && !activeLesson.is_completed) {
                    toggleCompletion(true);
                  }
                }}
              />
            ) : (
              <iframe 
                src={formatVideoUrl(activeLesson.video_url)} 
                className="absolute inset-0 w-full h-full"
                frameBorder="0" 
                allow="autoplay; fullscreen; picture-in-picture" 
                allowFullScreen
              ></iframe>
            )
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/50">
              Nenhum vídeo disponível para esta aula.
            </div>
          )}
        </div>

        {/* Conteúdo da Aula (Texto/Downloads) */}
        <div className="p-4 sm:p-6 md:p-10 max-w-4xl mx-auto w-full flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold break-words">{activeLesson?.title}</h2>
            
            <button 
              onClick={toggleCompletion}
              disabled={isToggling}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-full font-medium transition-colors whitespace-nowrap disabled:opacity-50 w-full sm:w-auto text-sm ${
                activeLesson?.is_completed 
                  ? 'bg-green-500/10 text-green-600 hover:bg-green-500/20' 
                  : 'bg-[var(--muted)] hover:bg-[var(--border)] text-[var(--muted-foreground)]'
              }`}
            >
              <CheckCircle2 size={20} className={activeLesson?.is_completed ? 'text-green-600' : ''} />
              {activeLesson?.is_completed ? 'Aula Concluída' : 'Marcar como concluída'}
            </button>
          </div>
          
          <div className="prose prose-slate dark:prose-invert max-w-none break-words">
            {activeLesson?.content ? (
              <div className="text-sm sm:text-base text-[var(--muted-foreground)] leading-relaxed whitespace-pre-wrap">
                {renderTextWithLinks(activeLesson.content)}
              </div>
            ) : (
              <p className="text-[var(--muted-foreground)] italic text-sm sm:text-base">Nenhum material de apoio para esta aula.</p>
            )}
          </div>

          {/* Área de Downloads */}
          {activeLesson?.file_url && (
            <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[var(--border)]">
              <h3 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                <FileText size={20} className="text-[var(--secondary)] shrink-0" />
                Materiais Complementares
              </h3>
              <div className="flex flex-col gap-3">
                <a 
                  href={activeLesson.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-[var(--secondary)] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-[var(--secondary)]/10 text-[var(--secondary)] rounded-lg shrink-0">
                      <FileText size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm sm:text-base truncate">Material de Apoio</p>
                      <p className="text-xs text-[var(--muted-foreground)]">Clique para acessar</p>
                    </div>
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-[var(--secondary)] shrink-0">Acessar</span>
                </a>
              </div>
            </div>
          )}

          {/* Avaliação da Aula */}
          <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[var(--border)]">
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 sm:p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <Star size={20} className="text-amber-500 shrink-0" />
                  O que achou desta aula?
                </h3>
                <p className="text-xs md:text-sm text-[var(--muted-foreground)]">
                  {userRating > 0 
                    ? `Você avaliou esta aula com ${userRating} de 5 estrelas.` 
                    : 'Deixe sua classificação para nos ajudar a melhorar o conteúdo.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 bg-[var(--background)] px-4 py-3 rounded-xl border border-[var(--border)] w-full sm:w-fit self-start md:self-auto shadow-sm">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mr-2 select-none">Estrelas:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = hoverRating !== null ? star <= hoverRating : star <= userRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => submitRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className={`transition-all duration-150 cursor-pointer hover:scale-125 ${
                          isFilled
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-[var(--muted-foreground)] opacity-30 hover:opacity-80'
                        }`}
                        title={`Avaliar com ${star} estrelas`}
                      >
                        <Star size={24} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Seção de Comentários */}
          <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-[var(--border)] space-y-6">
            <h3 className="text-lg sm:text-xl font-bold flex items-center gap-2 text-[var(--foreground)]">
              <MessageSquare size={22} className="text-[var(--secondary)] shrink-0" />
              Comentários e Dúvidas ({comments.length})
            </h3>

            <form onSubmit={submitComment} className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Dúvida ou sugestão? Comente algo sobre esta aula..."
                className="flex-1 bg-[var(--card)] text-[var(--foreground)] border border-[var(--border)] px-4 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)] transition-all"
                disabled={submittingComment}
              />
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="bg-[var(--secondary)] text-white hover:bg-[var(--secondary)]/90 font-medium px-5 py-3 rounded-xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-40 w-full sm:w-auto shrink-0"
              >
                {submittingComment ? '...' : <Send size={16} />}
                <span>Enviar</span>
              </button>
            </form>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
              {comments.filter(c => !c.parent_id).length === 0 ? (
                <div className="p-6 sm:p-8 text-center bg-[var(--card)]/40 border border-dashed border-[var(--border)] rounded-2xl">
                  <p className="text-sm text-[var(--muted-foreground)] italic">Seja o primeiro a comentar sobre esta aula!</p>
                </div>
              ) : (
                comments.filter(c => !c.parent_id).map((comment) => {
                  const repliesForComment = comments.filter(c => c.parent_id === comment.id);
                  return (
                    <motion.div
                      key={comment.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3.5 sm:p-4 bg-[var(--card)] border border-[var(--border)] rounded-2xl space-y-3 relative group hover:border-[var(--secondary)]/25 transition-all"
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--secondary)]/10 border border-[var(--secondary)]/20 flex items-center justify-center text-[var(--secondary)] font-bold text-xs uppercase shadow-inner select-none shrink-0">
                            {comment.user_name ? comment.user_name[0] : 'U'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-sm text-[var(--foreground)] truncate">{comment.user_name || 'Aluno'}</p>
                              {comment.user_role === 'ADMIN' && (
                                <span className="bg-[var(--secondary)]/10 text-[var(--secondary)] text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0">Suporte</span>
                              )}
                            </div>
                            <p className="text-[10px] text-[var(--muted-foreground)]">
                              {new Date(comment.created_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-sm text-[var(--muted-foreground)] leading-relaxed pl-0 sm:pl-10 whitespace-pre-wrap break-words select-text">
                        {comment.content}
                      </p>

                      <div className="flex items-center pl-0 sm:pl-10 pt-2 border-t border-[var(--border)]/30">
                        {/* Botão de curtir comentário principal */}
                        <button
                          onClick={() => toggleLikeComment(comment.id)}
                          className={`flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            comment.user_liked
                              ? 'text-red-500 hover:text-red-600'
                              : 'text-[var(--muted-foreground)] hover:text-red-500'
                          }`}
                        >
                          <Heart size={14} className={comment.user_liked ? 'fill-current' : ''} />
                          <span>{comment.likes_count || 0}</span>
                        </button>

                        {/* Botão de responder */}
                        <button
                          onClick={() => {
                            if (replyingToId === comment.id) {
                              setReplyingToId(null);
                            } else {
                              setReplyingToId(comment.id);
                              setReplyContent('');
                            }
                          }}
                          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--secondary)] cursor-pointer transition-colors ml-5"
                        >
                          <CornerDownRight size={14} />
                          <span>Responder</span>
                        </button>
                      </div>

                      {/* Formulário de resposta inline */}
                      {replyingToId === comment.id && (
                        <form onSubmit={(e) => submitReply(e, comment.id)} className="flex flex-col sm:flex-row gap-2 sm:pl-10 mt-2 bg-[var(--muted)]/20 p-3 rounded-xl border border-[var(--border)]/50">
                          <input
                            type="text"
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder={`Responder para ${comment.user_name}...`}
                            className="flex-1 bg-[var(--background)] text-[var(--foreground)] border border-[var(--border)] px-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[var(--secondary)] transition-all"
                            disabled={submittingReply}
                            autoFocus
                          />
                          <div className="flex gap-1.5 justify-end shrink-0">
                            <button
                              type="button"
                              onClick={() => setReplyingToId(null)}
                              className="px-3 py-2 text-xs border border-[var(--border)] rounded-xl text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-all font-medium cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReply || !replyContent.trim()}
                              className="bg-[var(--secondary)] text-white hover:bg-[var(--secondary)]/90 font-medium px-4 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs disabled:opacity-40 cursor-pointer"
                            >
                              {submittingReply ? '...' : <Send size={12} />}
                              <span>Responder</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Lista de respostas aninhadas */}
                      {repliesForComment.length > 0 && (
                        <div className="pl-3 sm:pl-10 md:pl-12 mt-3 space-y-3 border-l-2 border-[var(--border)]/60 ml-1 sm:ml-4">
                          {repliesForComment.map((reply) => (
                            <div key={reply.id} className="p-3 bg-[var(--muted)]/40 border border-[var(--border)]/50 rounded-xl space-y-2 relative">
                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 rounded-full bg-[var(--secondary)]/15 border border-[var(--secondary)]/30 flex items-center justify-center text-[var(--secondary)] font-bold text-[10px] uppercase shadow-inner select-none shrink-0">
                                    {reply.user_name ? reply.user_name[0] : 'U'}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <p className="font-semibold text-xs text-[var(--foreground)] truncate">{reply.user_name || 'Aluno'}</p>
                                      {reply.user_role === 'ADMIN' && (
                                        <span className="bg-[var(--secondary)]/10 text-[var(--secondary)] text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider shrink-0">Suporte</span>
                                      )}
                                    </div>
                                    <p className="text-[9px] text-[var(--muted-foreground)]">
                                      {new Date(reply.created_at).toLocaleDateString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              
                              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed pl-0 sm:pl-8 whitespace-pre-wrap break-words select-text">
                                {reply.content}
                              </p>
                              
                              <div className="flex items-center pl-0 sm:pl-8 pt-1">
                                <button
                                  onClick={() => toggleLikeComment(reply.id)}
                                  className={`flex items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                                    reply.user_liked
                                      ? 'text-red-500 hover:text-red-600'
                                      : 'text-[var(--muted-foreground)] hover:text-red-500'
                                  }`}
                                >
                                  <Heart size={12} className={reply.user_liked ? 'fill-current' : ''} />
                                  <span>{reply.likes_count || 0}</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar de Módulos (Playlist) */}
      <div className="w-full lg:w-96 bg-[var(--card)] flex flex-col h-auto lg:h-[calc(100vh-4rem)] lg:sticky lg:top-16 overflow-y-auto border-t lg:border-t-0 border-[var(--border)]">
        <div className="p-4 sm:p-6 border-b border-[var(--border)]">
          <h3 className="font-bold text-lg">Conteúdo do Curso</h3>
          
          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-medium text-[var(--muted-foreground)]">
                {course.total_lessons > 0 ? Math.round((course.completed_lessons / course.total_lessons) * 100) : 0}% concluído
              </span>
              <span className="text-[var(--muted-foreground)]">{course.completed_lessons}/{course.total_lessons} aulas</span>
            </div>
            <div className="w-full bg-[var(--muted)] rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-green-500 h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${course.total_lessons > 0 ? (course.completed_lessons / course.total_lessons) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="flex-1 p-4 space-y-4">
          {course.modules.map((module, mIndex) => (
            <div key={module.id} className="space-y-2">
              <h4 className="font-semibold text-sm text-[var(--muted-foreground)] uppercase tracking-wider px-2 pt-2">
                {module.title}
              </h4>
              <div className="space-y-1">
                {module.lessons?.map((lesson, lIndex) => {
                  const isActive = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => setActiveLesson(lesson)}
                      className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-colors ${
                        isActive 
                          ? 'bg-[var(--secondary)]/10 text-[var(--secondary)]' 
                          : 'hover:bg-[var(--muted)]'
                      }`}
                    >
                      <div className="mt-0.5">
                        {lesson.is_completed ? (
                          <CheckCircle2 size={18} className="text-green-500" />
                        ) : isActive ? (
                          <PlayCircle size={18} className="text-[var(--secondary)]" />
                        ) : (
                          <div className="w-[18px] h-[18px] rounded-full border-2 border-[var(--muted-foreground)] opacity-30"></div>
                        )}
                      </div>
                      <div>
                        <p className={`font-medium text-sm ${isActive ? 'text-[var(--secondary)]' : lesson.is_completed ? 'text-[var(--muted-foreground)]' : ''}`}>
                          {lIndex + 1}. {lesson.title}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-1">{lesson.duration !== undefined && lesson.duration !== null ? lesson.duration : 15} min</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating feedback toast notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-20 sm:bottom-24 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-[var(--card)] border border-green-500/30 text-[var(--foreground)] px-4 sm:px-5 py-3 rounded-xl shadow-xl flex items-center gap-2.5"
            id="toast-auto-complete"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse shrink-0" />
            <span className="text-sm font-medium">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notificação Flutuante de Avaliação (30s) - Sem bloquear a tela */}
      <AnimatePresence>
        {showRatingModal && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-20 sm:bottom-24 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-[var(--card)] border border-[var(--border)] rounded-2xl sm:max-w-xs sm:w-80 p-5 shadow-2xl space-y-4"
            id="toast-rating-prompt"
          >
            <button
              onClick={() => setShowRatingModal(false)}
              className="absolute top-3 right-3 text-[var(--muted-foreground)] hover:text-[var(--foreground)] p-1 rounded-lg hover:bg-[var(--muted)] transition-all"
              aria-label="Fechar notificação"
            >
              <X size={16} />
            </button>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 text-base font-bold">
                ⭐
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[var(--foreground)] tracking-tight">Avalie esta aula!</h4>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  O que está achando do conteúdo até agora? Deixe sua nota rápida:
                </p>
              </div>
            </div>

            <div className="flex justify-center items-center gap-1.5 py-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = hoverRating !== null ? star <= hoverRating : star <= userRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => submitRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="transition-transform duration-150 cursor-pointer hover:scale-125 p-0.5"
                    title={`Avaliar com ${star} estrelas`}
                  >
                    <Star size={24} className={isFilled ? 'text-amber-500 fill-amber-500' : 'text-[var(--muted-foreground)] opacity-30 hover:opacity-80'} />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

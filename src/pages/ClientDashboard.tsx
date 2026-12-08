import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  PlayCircle, 
  Lock, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  Calculator, 
  Table, 
  ExternalLink, 
  MessageCircle,
  FolderSymlink,
  Globe,
  Star,
  Zap,
  Video,
  FileText,
  ListTodo,
  BarChart3,
  Users,
  ShieldCheck,
  Link2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from '../components/OptimizedImage';
import { 
  getOptimizedImageUrl, 
  handleImageFallback, 
  FALLBACK_BANNER_URL, 
  FALLBACK_COURSE_URL 
} from '../utils/imageOptimizer';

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

type Course = {
  id: number;
  title: string;
  description: string;
  image_url: string;
  total_lessons: number;
  completed_lessons: number;
  has_access: boolean;
};

type Lesson = {
  id: number;
  title: string;
  duration: number;
  video_url: string;
  is_completed: boolean;
};

type Module = {
  id: number;
  title: string;
  image_url?: string;
  lessons: Lesson[];
};

type CourseDetail = {
  id: number;
  title: string;
  description: string;
  image_url: string;
  modules: Module[];
};

const getModuleImage = (title: string, index: number) => {
  const normalized = title.toLowerCase();
  
  if (normalized.includes('comece') || normalized.includes('boas') || normalized.includes('introdu') || normalized.includes('primeir')) {
    return 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
  }
  if (normalized.includes('venda') || normalized.includes('comercial') || normalized.includes('estrutura') || normalized.includes('funil')) {
    return 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80';
  }
  if (normalized.includes('capt') || normalized.includes('tráfego') || normalized.includes('lead') || normalized.includes('mecanismo') || normalized.includes('maquina')) {
    return 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80';
  }
  if (normalized.includes('encerra') || normalized.includes('fim') || normalized.includes('bonus') || normalized.includes('bônus') || normalized.includes('concl') || normalized.includes('final')) {
    return 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=600&q=80';
  }

  const sampleImages = [
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80',
    'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=600&q=80',
  ];

  return sampleImages[index % sampleImages.length];
};

export function ClientDashboard() {
  const { user, token } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [activeCourseDetail, setActiveCourseDetail] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [lockedCourse, setLockedCourse] = useState<Course | null>(null);
  
  // Dashboard Links State
  const [dashboardLinks, setDashboardLinks] = useState<DashboardLink[]>([]);

  const fetchDashboardLinks = async () => {
    try {
      const res = await fetch('/api/dashboard-links');
      if (res.ok) {
        const data = await res.json();
        setDashboardLinks(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Erro ao buscar links do dashboard:', err);
    }
  };

  const [linksCardSettings, setLinksCardSettings] = useState<{
    title: string;
    desc: string;
    url: string;
    image: string;
    enabled: boolean;
  }>({
    title: 'Biblioteca de Links',
    desc: 'Acesse o acervo completo de planilhas e arquivos do consultor',
    url: '/library',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    enabled: true
  });
  const [bannerSettings, setBannerSettings] = useState<{
    url: string;
    mobileUrl: string;
    link: string;
  }>({
    url: '',
    mobileUrl: '',
    link: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        setLinksCardSettings({
          title: data.links_card_title || 'Biblioteca de Links',
          desc: data.links_card_desc || 'Acesse o acervo completo de planilhas e arquivos do consultor',
          url: data.links_card_url || '/library',
          image: data.links_card_image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
          enabled: data.links_card_enabled !== 'false'
        });
        setBannerSettings({
          url: data.banner_url || '',
          mobileUrl: data.banner_mobile_url || '',
          link: data.banner_link || ''
        });
      })
      .catch(err => console.error(err));

    fetchDashboardLinks();
  }, []);

  const renderLinkIcon = (iconName: string, size = 24) => {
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
      default: return <ExternalLink size={size} />;
    }
  };

  const getLinkThemeClasses = (themeId: string) => {
    switch (themeId) {
      case 'green':
        return {
          cardBorder: 'border-[#25D366]/30 hover:shadow-[0_0_25px_rgba(37,211,102,0.2)]',
          iconBox: 'bg-[#25D366]/15 border-[#25D366]/30 text-[#25D366]',
          badge: 'text-[#25D366] bg-[#25D366]/10 border-[#25D366]/20',
          textHover: 'group-hover:text-[#25D366]',
          textAccent: 'text-[#25D366]'
        };
      case 'cyan':
        return {
          cardBorder: 'border-cyan-500/30 hover:shadow-[0_0_25px_rgba(6,182,212,0.2)]',
          iconBox: 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400',
          badge: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
          textHover: 'group-hover:text-cyan-400',
          textAccent: 'text-cyan-400'
        };
      case 'amber':
        return {
          cardBorder: 'border-amber-500/30 hover:shadow-[0_0_25px_rgba(245,158,11,0.2)]',
          iconBox: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
          badge: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
          textHover: 'group-hover:text-amber-400',
          textAccent: 'text-amber-400'
        };
      case 'purple':
        return {
          cardBorder: 'border-purple-500/30 hover:shadow-[0_0_25px_rgba(168,85,247,0.2)]',
          iconBox: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
          badge: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
          textHover: 'group-hover:text-purple-400',
          textAccent: 'text-purple-400'
        };
      case 'rose':
        return {
          cardBorder: 'border-rose-500/30 hover:shadow-[0_0_25px_rgba(244,63,94,0.2)]',
          iconBox: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
          badge: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
          textHover: 'group-hover:text-rose-400',
          textAccent: 'text-rose-400'
        };
      case 'emerald':
        return {
          cardBorder: 'border-emerald-500/30 hover:shadow-[0_0_25px_rgba(16,185,129,0.2)]',
          iconBox: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
          badge: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
          textHover: 'group-hover:text-emerald-400',
          textAccent: 'text-emerald-400'
        };
      default: // blue
        return {
          cardBorder: 'border-[var(--secondary)]/30 hover:shadow-[0_0_25px_rgba(0,102,255,0.2)]',
          iconBox: 'bg-[var(--secondary)]/15 border-[var(--secondary)]/30 text-[var(--secondary)]',
          badge: 'text-[var(--secondary)] bg-[var(--secondary)]/10 border-[var(--secondary)]/20',
          textHover: 'group-hover:text-[var(--secondary)]',
          textAccent: 'text-[var(--secondary)]'
        };
    }
  };

  // Load basic courses
  useEffect(() => {
    fetch('/api/client/courses', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then((data: Course[]) => {
        const safeCourses = Array.isArray(data) ? data : [];
        setCourses(safeCourses);
        if (safeCourses.length > 0) {
          const savedId = localStorage.getItem('arco_active_course_id');
          let selected = safeCourses.find(c => c.id.toString() === savedId);
          
          if (!selected || !selected.has_access) {
            selected = safeCourses.find(c => c.has_access) || safeCourses[0];
          }
          
          setActiveCourse(selected);
          localStorage.setItem('arco_active_course_id', selected.id.toString());
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [token]);

  // Load detailed active course data
  useEffect(() => {
    if (!activeCourse || !activeCourse.has_access) {
      setActiveCourseDetail(null);
      return;
    }

    setLoadingDetail(true);
    fetch(`/api/client/courses/${activeCourse.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then((data: CourseDetail) => {
        setActiveCourseDetail(data);
        setLoadingDetail(false);
      })
      .catch(err => {
        console.error(err);
        setLoadingDetail(false);
      });
  }, [activeCourse, token]);

  const handleSelectCourse = (course: Course) => {
    if (!course.has_access) {
      setLockedCourse(course);
      return;
    }
    setActiveCourse(course);
    localStorage.setItem('arco_active_course_id', course.id.toString());
  };

  const getLastWatchedOrCreate = (): { lesson: Lesson, module: Module } | null => {
    if (!activeCourseDetail || !activeCourseDetail.modules) return null;
    
    try {
      const saved = localStorage.getItem(`arco_last_watched_lesson_${activeCourseDetail.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as Lesson;
        for (const m of activeCourseDetail.modules) {
          const l = m.lessons?.find(les => les.id === parsed.id);
          if (l) return { lesson: l, module: m };
        }
      }
    } catch (e) {
      console.error(e);
    }

    let firstLesson: Lesson | null = null;
    let firstModule: Module | null = null;

    for (const m of activeCourseDetail.modules) {
      if (m.lessons && m.lessons.length > 0) {
        if (!firstLesson) {
          firstLesson = m.lessons[0];
          firstModule = m;
        }
        const incomplete = m.lessons.find(l => !l.is_completed);
        if (incomplete) {
          return { lesson: incomplete, module: m };
        }
      }
    }

    if (firstLesson && firstModule) {
      return { lesson: firstLesson, module: firstModule };
    }

    return null;
  };

  const handleStartLesson = (lesson: Lesson, courseId: number) => {
    localStorage.setItem(`arco_last_watched_lesson_${courseId}`, JSON.stringify(lesson));
    navigate(`/dashboard/course/${courseId}`);
  };

  const handleModuleClick = (mod: Module) => {
    if (mod.lessons && mod.lessons.length > 0) {
      handleStartLesson(mod.lessons[0], activeCourseDetail!.id);
    } else {
      navigate(`/dashboard/course/${activeCourseDetail!.id}`);
    }
  };

  const otherCourses = Array.isArray(courses) ? courses.filter(c => !activeCourse || c.id !== activeCourse.id) : [];
  const continueInfo = getLastWatchedOrCreate();

  if (loading) {
    return (
      <div className="bg-[#05070a] text-white min-h-[calc(100vh-4rem)] flex items-center justify-center font-mono text-xs tracking-widest uppercase">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[var(--secondary)] border-t-transparent rounded-full animate-spin"></div>
          <span>Carregando plataforma...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#05070a] text-white min-h-[calc(100vh-4rem)] pb-24 sm:pb-20 select-none overflow-x-clip">
      {activeCourse ? (
        <>
          {/* Static Clickable Hero Banner Image */}
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 md:pt-8">
            {(() => {
              const desktopImg = bannerSettings.url || activeCourse?.image_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80';
              const mobileImg = bannerSettings.mobileUrl || desktopImg;
              const bannerLink = bannerSettings.link;

              const handleBannerClick = () => {
                if (!bannerLink) return;
                if (bannerLink.startsWith('http://') || bannerLink.startsWith('https://')) {
                  window.open(bannerLink, '_blank', 'noopener,noreferrer');
                } else {
                  navigate(bannerLink);
                }
              };

              return (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  onClick={handleBannerClick}
                  className={`relative w-full rounded-2xl overflow-hidden border border-white/10 bg-[#080c14] shadow-2xl transition-all duration-300 group ${
                    bannerLink ? 'cursor-pointer hover:border-[var(--secondary)]/50 hover:shadow-[0_0_35px_rgba(0,102,255,0.25)]' : ''
                  }`}
                >
                  <img
                    src={getOptimizedImageUrl(desktopImg, { width: 1440, quality: 80 })}
                    alt="Banner da Área de Membros"
                    loading="eager"
                    decoding="async"
                    onError={(e) => handleImageFallback(e, FALLBACK_BANNER_URL)}
                    className={`w-full h-auto max-h-[460px] object-cover transition-transform duration-700 group-hover:scale-[1.01] ${
                      bannerSettings.mobileUrl ? 'hidden sm:block' : 'block'
                    }`}
                    referrerPolicy="no-referrer"
                  />

                  {bannerSettings.mobileUrl && (
                    <img
                      src={getOptimizedImageUrl(mobileImg, { width: 720, quality: 80 })}
                      alt="Banner Mobile"
                      loading="eager"
                      decoding="async"
                      onError={(e) => handleImageFallback(e, FALLBACK_BANNER_URL)}
                      className="w-full h-auto max-h-[380px] object-cover sm:hidden transition-transform duration-700 group-hover:scale-[1.01]"
                      referrerPolicy="no-referrer"
                    />
                  )}

                  {bannerLink && (
                    <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-[25deg] -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-out pointer-events-none" />
                  )}
                </motion.div>
              );
            })()}
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 sm:mt-14 md:mt-16 space-y-10 sm:space-y-16">
            
            {/* Active Course Modules */}
            <div className="space-y-5 sm:space-y-6">
              <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-white/95 flex items-center gap-2.5 uppercase font-sans">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--secondary)] shadow-[0_0_10px_var(--secondary)] animate-pulse shrink-0" />
                Módulos do Curso
              </h2>

              {loadingDetail ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-[210px] sm:h-[250px] lg:h-[280px] bg-[#0e121a] rounded-xl border border-white/5 animate-pulse" />
                  ))}
                </div>
              ) : activeCourseDetail && activeCourseDetail.modules && activeCourseDetail.modules.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {activeCourseDetail.modules.map((mod, index) => {
                    const mImage = mod.image_url || getModuleImage(mod.title, index);
                    const isHighlighted = index === 0;

                    return (
                      <motion.div
                        key={mod.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: index * 0.05 }}
                        whileHover={{ y: -6 }}
                        onClick={() => handleModuleClick(mod)}
                        className={`group cursor-pointer relative rounded-xl flex flex-col justify-end p-4 sm:p-5 h-[210px] sm:h-[250px] lg:h-[280px] bg-[#0e121a] overflow-hidden border transition-all duration-300 ${
                          isHighlighted 
                            ? 'border-[var(--secondary)]/40 shadow-lg shadow-[var(--secondary)]/5' 
                            : 'border-white/5 hover:border-white/15'
                        }`}
                      >
                        {mImage ? (
                          <>
                            <OptimizedImage
                              src={mImage}
                              alt={mod.title}
                              targetWidth={480}
                              quality={75}
                              fallbackSrc={FALLBACK_COURSE_URL}
                              className="absolute inset-0 w-full h-full pointer-events-none"
                              imgClassName="w-full h-full object-cover opacity-60 group-hover:scale-105 group-hover:opacity-75 transition-all duration-700"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#05070a] via-[#05070a]/30 to-transparent pointer-events-none z-10" />
                          </>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#131924]">
                            <span className="text-4xl text-white/10 group-hover:text-white/20 transition-colors">🖼️</span>
                          </div>
                        )}

                        <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-[25deg] -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-out pointer-events-none z-20" />

                        <div className="relative z-10 space-y-1.5 text-left">
                          <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--secondary)] font-mono">
                            Módulo {index + 1}
                          </span>
                          <h3 className="font-extrabold text-white text-base md:text-lg leading-snug group-hover:text-[var(--secondary)] transition-colors select-none">
                            {mod.title}
                          </h3>
                          <p className="text-[11px] text-white/50 leading-relaxed font-mono">
                            {mod.lessons?.length || 0} aulas disponíveis
                          </p>
                        </div>

                        {isHighlighted && (
                          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--secondary)] to-cyan-400 z-10" />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-[#0e121a] border border-white/5 text-center text-white/40 text-sm font-light italic">
                  Este curso não possui módulos definidos ainda.
                </div>
              )}
            </div>

            {/* ======================================================== */}
            {/* DEDICATED LINKS IMPORTANTES SECTION                      */}
            {/* ======================================================== */}
            <div className="space-y-5 sm:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-wider text-white uppercase font-sans flex items-center gap-2.5">
                  <FolderSymlink className="text-[var(--secondary)] shrink-0" size={22} />
                  Links Importantes & Ferramentas
                </h2>
                <span className="text-xs font-mono text-[var(--muted-foreground)] uppercase hidden sm:block">
                  Acesso rápido às ferramentas essenciais
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {dashboardLinks.filter(link => link.enabled && link.url !== '/checklist').map(link => {
                  const theme = getLinkThemeClasses(link.color_theme);
                  const isExternal = link.url.startsWith('http://') || link.url.startsWith('https://');

                  return (
                    <motion.div
                      key={link.id}
                      whileHover={{ y: -6 }}
                      onClick={() => {
                        if (isExternal) {
                          window.open(link.url, '_blank');
                        } else {
                          navigate(link.url);
                        }
                      }}
                      className={`group cursor-pointer relative rounded-2xl overflow-hidden bg-[#0e121a] border ${theme.cardBorder} p-5 sm:p-6 flex flex-col justify-between space-y-4 transition-all duration-300 min-h-[180px] sm:min-h-[200px]`}
                    >
                      {link.image_url && (
                        <div className="aspect-video w-full rounded-xl overflow-hidden bg-black/40 border border-white/10 mb-1">
                          <OptimizedImage 
                            src={link.image_url} 
                            alt={link.title} 
                            targetWidth={500}
                            quality={75}
                            fallbackSrc={FALLBACK_COURSE_URL}
                            className="w-full h-full"
                            imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl ${theme.iconBox} border flex items-center justify-center shrink-0`}>
                          {renderLinkIcon(link.icon, 22)}
                        </div>
                        <span className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded border truncate ${theme.badge}`}>
                          {link.category || 'FERRAMENTA'}
                        </span>
                      </div>

                      <div className="space-y-1 min-w-0">
                        <h3 className={`font-extrabold text-white text-base ${theme.textHover} transition-colors`}>
                          {link.title}
                        </h3>
                        <p className="text-xs text-white/50 leading-relaxed line-clamp-2">
                          {link.url === '/tracker' 
                            ? 'Acompanhe sua meta mensal e registre seus leads, reuniões e vendas.' 
                            : link.description}
                        </p>
                      </div>

                      <div className={`flex items-center gap-1.5 text-xs font-bold ${theme.textAccent} pt-2`}>
                        <span>Acessar</span>
                        {isExternal ? <ExternalLink size={14} /> : <ChevronRight size={14} />}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Continue Watching Section */}
            {continueInfo && (
              <div className="space-y-5 sm:space-y-6">
                <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-white/95 flex items-center gap-2.5 uppercase font-sans">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse shrink-0" />
                  Continuar Assistindo
                </h2>
                
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -4 }}
                  onClick={() => handleStartLesson(continueInfo.lesson, activeCourse.id)}
                  className="group cursor-pointer w-full max-w-xl relative rounded-xl overflow-hidden bg-[#0e121a] border border-white/5 hover:border-[var(--secondary)]/30 transition-all duration-300 p-3.5 sm:p-4 flex items-center gap-3 sm:gap-4"
                >
                  <div className="w-24 sm:w-32 shrink-0 aspect-[16/10] bg-[#1a2333] rounded-lg overflow-hidden relative">
                    <OptimizedImage
                      src="https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=300&q=80"
                      alt="Continuar"
                      targetWidth={300}
                      quality={75}
                      fallbackSrc={FALLBACK_COURSE_URL}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none z-20">
                      <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white text-xs select-none shadow">
                        ▶
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col justify-center text-left space-y-1 min-w-0 flex-1">
                    <span className="text-[10px] font-bold text-[var(--secondary)] tracking-widest uppercase font-mono">RETOMAR AULA</span>
                    <h4 className="font-bold text-white text-sm line-clamp-1 group-hover:text-[var(--secondary)] transition-colors">
                      {continueInfo.lesson.title}
                    </h4>
                    <p className="text-[11px] text-white/45 truncate">
                      {continueInfo.lesson.duration || 15} minutos de duração
                    </p>
                  </div>

                  <div className="absolute bottom-0 left-0 h-0.5 bg-[var(--secondary)] w-1/3 transition-all duration-500 group-hover:w-full" />
                </motion.div>
              </div>
            )}

            {/* Other Courses Section */}
            {otherCourses.length > 0 && (
              <div className="space-y-5 sm:space-y-6">
                <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-white/95 flex items-center gap-2.5 uppercase font-sans">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)] animate-pulse shrink-0" />
                  Ver Outros Cursos
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-8">
                  {otherCourses.map((other, index) => (
                    <motion.div
                      key={other.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: index * 0.05 }}
                      whileHover={{ y: -6 }}
                    >
                      <div
                        onClick={() => handleSelectCourse(other)}
                        className="group cursor-pointer flex flex-col h-full bg-[#0e121a] rounded-xl overflow-hidden border border-white/5 hover:border-white/10 transition-all duration-300 relative"
                      >
                        <div className="aspect-video w-full relative overflow-hidden bg-[#161c26]">
                          {other.image_url ? (
                            <OptimizedImage
                              src={other.image_url}
                              alt={other.title}
                              targetWidth={640}
                              quality={75}
                              fallbackSrc={FALLBACK_COURSE_URL}
                              className="w-full h-full"
                              imgClassName={`w-full h-full object-cover opacity-60 group-hover:opacity-85 transition-transform duration-700 group-hover:scale-105 ${
                                !other.has_access ? 'grayscale opacity-30' : ''
                              }`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/10 text-xs">
                              Sem imagem
                            </div>
                          )}

                          <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-[25deg] -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-out pointer-events-none z-10" />

                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-20">
                            {other.has_access ? (
                              <ChevronRight size={32} className="text-white drop-shadow-2xl scale-90 group-hover:scale-110 transition-transform duration-300" />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-black/50 flex items-center justify-center text-white/50">🔒</div>
                            )}
                          </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col text-left space-y-2">
                          <h3 className="font-extrabold text-white text-base md:text-lg leading-snug group-hover:text-[var(--secondary)] transition-colors">
                            {other.title}
                          </h3>
                          <p className="text-white/45 text-xs line-clamp-2 leading-relaxed flex-grow font-light">
                            {other.description}
                          </p>
                          
                          <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-white/40">
                            {other.has_access ? (
                              <span className="text-[var(--secondary)] font-medium">Outro Curso Disponível</span>
                            ) : (
                              <span className="flex items-center gap-1">🔒 Bloqueado</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/5 border border-white/10 mb-6 text-2xl">
            📚
          </div>
          <h2 className="text-2xl font-black uppercase tracking-wider mb-2">Nenhum Curso Ativo</h2>
          <p className="text-[var(--muted-foreground)] max-w-md mx-auto text-sm font-light">
            Sua conta não possui cursos ativos. Entre em contato com a equipe de suporte para liberar seus acessos.
          </p>
        </div>
      )}

      {/* Signature & copyright requested by user */}
      <div className="mt-16 sm:mt-24 pt-8 px-4 border-t border-white/5 text-center flex items-center justify-center gap-1.5 opacity-40 text-[11px] tracking-widest font-mono select-none text-white/40">
        <span>© 2026 Samuel Galdino. Todos os direitos reservados.</span>
      </div>

      {/* Locked Course Modal */}
      <AnimatePresence>
        {lockedCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[#0e121a] w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden border border-white/10 my-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5 text-white/50 text-xl">
                  🔒
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">Acesso Restrito</h3>
                <p className="text-white/60 mb-6 text-xs font-light">
                  Você ainda não tem acesso ao curso <strong>{lockedCourse.title}</strong>. 
                  Entre em contato com o suporte para verificar a liberação.
                </p>
                <div className="flex flex-col gap-3">
                  <a 
                    href="https://wa.me/5562981635849?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20para%20liberar%20o%20curso%20Arco%20Growth" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-xs"
                  >
                    Falar com Suporte
                  </a>
                  <button 
                    onClick={() => setLockedCourse(null)}
                    className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 text-white rounded-xl font-medium transition-colors text-xs"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

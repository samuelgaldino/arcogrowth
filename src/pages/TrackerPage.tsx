import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  TrendingUp, 
  DollarSign, 
  Users, 
  Target, 
  Calendar, 
  CheckCircle2, 
  Trophy, 
  Award, 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown, 
  Edit3, 
  RefreshCw, 
  X, 
  Eye, 
  UserCheck, 
  Zap, 
  Briefcase,
  HelpCircle,
  Clock
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

// Types
export interface CommercialMetric {
  id?: string;
  user_id: number;
  month_year: string;
  goal_value: number;
  sales_value: number;
  leads_count: number;
  meetings_count: number;
  deals_count: number;
  updated_at?: string | null;
}

export interface StudentMetricRow {
  user_id: number;
  name: string;
  email: string;
  role: string;
  id: string;
  goal_value: number;
  sales_value: number;
  leads_count: number;
  meetings_count: number;
  deals_count: number;
  updated_at: string | null;
}

export interface AdminSummary {
  total_leads: number;
  total_meetings: number;
  total_deals: number;
  total_sales: number;
  total_goal: number;
  conversion_lead_to_meeting: number;
  conversion_meeting_to_deal: number;
  average_ticket: number;
  goal_progress_percent: number;
}

// Helpers
export const formatCurrency = (val: number | string | undefined | null): string => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0
  }).format(num);
};

export const formatCurrencyFull = (val: number | string | undefined | null): string => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

export const formatPercent = (val: number | undefined | null): string => {
  const num = Number(val) || 0;
  return `${num.toFixed(1).replace('.', ',')}%`;
};

export const formatDateTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return 'Não atualizado';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  } catch {
    return dateStr;
  }
};

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function TrackerPage() {
  const { user, token, viewMode } = useAuth();

  // Mode: Admin vs Client (respects "Ver como Aluno" toggle from sidebar)
  const isActualAdmin = user?.role === 'ADMIN';
  const isAdminView = isActualAdmin && viewMode === 'ADMIN';

  // Current selected month: defaults to current month in YYYY-MM
  const getCurrentMonthStr = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  };

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthStr());
  const [adminTab, setAdminTab] = useState<'TURMA' | 'MEU_LANCAMENTO'>('TURMA');

  // Client State
  const [clientMetric, setClientMetric] = useState<CommercialMetric>({
    user_id: user?.id || 0,
    month_year: selectedMonth,
    goal_value: 0,
    sales_value: 0,
    leads_count: 0,
    meetings_count: 0,
    deals_count: 0,
    updated_at: null
  });

  // Admin State
  const [adminSummary, setAdminSummary] = useState<AdminSummary>({
    total_leads: 0,
    total_meetings: 0,
    total_deals: 0,
    total_sales: 0,
    total_goal: 0,
    conversion_lead_to_meeting: 0,
    conversion_meeting_to_deal: 0,
    average_ticket: 0,
    goal_progress_percent: 0
  });
  const [students, setStudents] = useState<StudentMetricRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof StudentMetricRow | 'progress_percent'>('sales_value');
  const [sortAsc, setSortAsc] = useState(false);

  // Modals
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<StudentMetricRow | null>(null);

  // Form states for Update Modal
  const [updateMode, setUpdateMode] = useState<'INCREMENT' | 'SET'>('INCREMENT');
  const [leadsInput, setLeadsInput] = useState<string>('');
  const [meetingsInput, setMeetingsInput] = useState<string>('');
  const [dealsInput, setDealsInput] = useState<string>('');
  const [salesInput, setSalesInput] = useState<string>('');
  const [goalInput, setGoalInput] = useState<string>('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Month Display
  const monthDisplay = useMemo(() => {
    const [year, month] = selectedMonth.split('-');
    const monthIndex = parseInt(month, 10) - 1;
    return `${MONTH_NAMES[monthIndex] || month} de ${year}`;
  }, [selectedMonth]);

  // Navigate Months
  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    let prevY = y;
    let prevM = m - 1;
    if (prevM < 1) {
      prevM = 12;
      prevY -= 1;
    }
    setSelectedMonth(`${prevY}-${String(prevM).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    let nextY = y;
    let nextM = m + 1;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    setSelectedMonth(`${nextY}-${String(nextM).padStart(2, '0')}`);
  };

  // Load Data
  const loadData = async () => {
    if (!token) return;
    setIsLoading(true);

    try {
      if (isAdminView && adminTab === 'TURMA') {
        // Fetch Admin Consolidated Data
        const res = await fetch(`/api/commercial-metrics?month=${selectedMonth}&admin_all=true`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Falha ao carregar métricas');
        const data = await res.json();
        setAdminSummary(data.summary || {});
        setStudents(data.students || []);
      } else {
        // Fetch Individual User Metric (either regular client or admin testing personal view)
        const res = await fetch(`/api/commercial-metrics?month=${selectedMonth}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Falha ao carregar métricas');
        const data = await res.json();
        setClientMetric({
          ...data,
          goal_value: Number(data.goal_value) || 0,
          sales_value: Number(data.sales_value) || 0,
          leads_count: Number(data.leads_count) || 0,
          meetings_count: Number(data.meetings_count) || 0,
          deals_count: Number(data.deals_count) || 0
        });
      }
    } catch (err) {
      console.error(err);
      showToast('Erro ao carregar dados do Controle Comercial', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth, isAdminView, adminTab, token]);

  // Handle Goal Update
  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsSaving(true);

    try {
      const cleanVal = parseFloat(goalInput.replace(/[^\d.-]/g, '')) || 0;
      const res = await fetch('/api/commercial-metrics/goal', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          month_year: selectedMonth,
          goal_value: cleanVal
        })
      });

      if (!res.ok) throw new Error('Erro ao salvar meta');
      const updated = await res.json();
      setClientMetric(prev => ({ ...prev, goal_value: Number(updated.goal_value) || 0, updated_at: updated.updated_at }));
      setIsGoalModalOpen(false);
      showToast('Meta mensal atualizada com sucesso!');
      if (isAdminView) loadData();
    } catch (err) {
      console.error(err);
      showToast('Erro ao salvar meta', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Open Update Numbers Modal
  const openUpdateModal = () => {
    setUpdateMode('INCREMENT');
    setLeadsInput('');
    setMeetingsInput('');
    setDealsInput('');
    setSalesInput('');
    setIsUpdateModalOpen(true);
  };

  // Open Goal Modal
  const openGoalModal = () => {
    setGoalInput(String(clientMetric.goal_value || ''));
    setIsGoalModalOpen(true);
  };

  // Handle Save Numbers (Increment or Set)
  const handleSaveNumbers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsSaving(true);

    try {
      const parseNum = (val: string) => {
        if (!val) return undefined;
        const cleaned = parseFloat(val.replace(/[^\d.-]/g, ''));
        return isNaN(cleaned) ? 0 : cleaned;
      };

      const payload: any = {
        month_year: selectedMonth,
        mode: updateMode
      };

      if (leadsInput !== '') payload.leads_count = parseNum(leadsInput);
      if (meetingsInput !== '') payload.meetings_count = parseNum(meetingsInput);
      if (dealsInput !== '') payload.deals_count = parseNum(dealsInput);
      if (salesInput !== '') payload.sales_value = parseNum(salesInput);

      const res = await fetch('/api/commercial-metrics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Erro ao atualizar números');
      const updated = await res.json();

      setClientMetric({
        ...updated,
        goal_value: Number(updated.goal_value) || 0,
        sales_value: Number(updated.sales_value) || 0,
        leads_count: Number(updated.leads_count) || 0,
        meetings_count: Number(updated.meetings_count) || 0,
        deals_count: Number(updated.deals_count) || 0
      });

      setIsUpdateModalOpen(false);
      showToast(updateMode === 'INCREMENT' ? 'Lançamento diário somado com sucesso!' : 'Números do mês atualizados!');
      if (isAdminView) loadData();
    } catch (err) {
      console.error(err);
      showToast('Erro ao atualizar números', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Client Calculations
  const clientProgressPercent = useMemo(() => {
    if (!clientMetric.goal_value || clientMetric.goal_value <= 0) return 0;
    return (clientMetric.sales_value / clientMetric.goal_value) * 100;
  }, [clientMetric]);

  const clientRemainingToGoal = useMemo(() => {
    return Math.max(0, (clientMetric.goal_value || 0) - (clientMetric.sales_value || 0));
  }, [clientMetric]);

  const clientConversionLeadMeeting = useMemo(() => {
    if (!clientMetric.leads_count || clientMetric.leads_count <= 0) return 0;
    return (clientMetric.meetings_count / clientMetric.leads_count) * 100;
  }, [clientMetric]);

  const clientConversionMeetingDeal = useMemo(() => {
    if (!clientMetric.meetings_count || clientMetric.meetings_count <= 0) return 0;
    return (clientMetric.deals_count / clientMetric.meetings_count) * 100;
  }, [clientMetric]);

  const clientAverageTicket = useMemo(() => {
    if (!clientMetric.deals_count || clientMetric.deals_count <= 0) return 0;
    return clientMetric.sales_value / clientMetric.deals_count;
  }, [clientMetric]);

  // Filter & Sort Students for Admin Table
  const filteredStudents = useMemo(() => {
    let list = [...students];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(s => 
        (s.name && s.name.toLowerCase().includes(q)) || 
        (s.email && s.email.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      let aVal: any = a[sortField as keyof StudentMetricRow];
      let bVal: any = b[sortField as keyof StudentMetricRow];

      if (sortField === 'progress_percent') {
        const aGoal = Number(a.goal_value) || 0;
        const bGoal = Number(b.goal_value) || 0;
        aVal = aGoal > 0 ? (Number(a.sales_value) / aGoal) * 100 : 0;
        bVal = bGoal > 0 ? (Number(b.sales_value) / bGoal) * 100 : 0;
      } else {
        if (sortField === 'name' || sortField === 'email') {
          aVal = (aVal || '').toLowerCase();
          bVal = (bVal || '').toLowerCase();
        } else if (sortField === 'updated_at') {
          aVal = aVal ? new Date(aVal).getTime() : 0;
          bVal = bVal ? new Date(bVal).getTime() : 0;
        } else {
          aVal = Number(aVal) || 0;
          bVal = Number(bVal) || 0;
        }
      }

      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });

    return list;
  }, [students, searchTerm, sortField, sortAsc]);

  const handleSort = (field: keyof StudentMetricRow | 'progress_percent') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false); // default desc for metric values
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 overflow-x-clip px-4 py-6 pb-24 text-white sm:px-6 sm:py-8 lg:space-y-8 lg:px-8 lg:pb-16">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 lg:top-6 left-4 right-4 sm:left-auto sm:right-6 z-50 px-4 sm:px-5 py-3 rounded-xl shadow-2xl backdrop-blur-md border flex items-center gap-3 text-xs sm:text-sm font-semibold ${
              toastMsg.type === 'success' 
                ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40 shadow-emerald-950/50' 
                : 'bg-red-950/90 text-red-300 border-red-500/40 shadow-red-950/50'
            }`}
          >
            {toastMsg.type === 'success' ? <CheckCircle2 size={18} className="shrink-0" /> : <X size={18} className="shrink-0" />}
            <span className="min-w-0 break-words">{toastMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP HEADER & MONTH SELECTOR */}
      <div className="flex flex-col gap-4 sm:gap-5 rounded-2xl border border-white/10 bg-[#0b0e0c]/80 p-4 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-[#F59E0B] shadow-[0_0_15px_rgba(245,158,11,0.15)]">
              <Briefcase size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white flex flex-wrap items-center gap-2 sm:gap-2.5">
                Controle Comercial
                {isAdminView && (
                  <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/35">
                    Visão Gestor
                  </span>
                )}
              </h1>
              <p className="text-xs md:text-sm text-white/50 mt-0.5">
                {isAdminView 
                  ? 'Acompanhamento consolidado de metas e funil comercial de todos os empresários' 
                  : 'Acompanhe sua meta mensal e registre seus leads, reuniões e vendas de consórcio.'}
              </p>
            </div>
          </div>
        </div>

        {/* Month Selector Bar */}
        <div className="flex w-full sm:w-auto max-w-full flex-wrap items-center justify-between gap-1 rounded-xl border border-white/10 bg-black/20 p-1.5 xl:shrink-0">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-lg hover:bg-white/5 text-white/70 hover:text-white transition-colors shrink-0"
            title="Mês Anterior"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-1 py-1 sm:px-3">
            <Calendar size={15} className="text-[#F59E0B] shrink-0" />
            <span className="whitespace-nowrap text-xs sm:text-sm font-bold tracking-wide uppercase font-mono text-white truncate">
              {monthDisplay}
            </span>
          </div>

          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg hover:bg-white/5 text-white/70 hover:text-white transition-colors shrink-0"
            title="Próximo Mês"
          >
            <ChevronRight size={18} />
          </button>

          {selectedMonth !== getCurrentMonthStr() && (
            <button
              onClick={() => setSelectedMonth(getCurrentMonthStr())}
              className="w-full sm:w-auto text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-amber-400 border border-amber-400/20 transition-colors sm:ml-1"
            >
              Mês Atual
            </button>
          )}
        </div>
      </div>

      {/* ADMIN TABS SWITCH (Turma vs Lançamento Próprio) */}
      {isAdminView && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
          <div className="w-full sm:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 bg-[#0b0e0c] p-1.5 rounded-xl border border-white/10">
            <button
              onClick={() => setAdminTab('TURMA')}
              className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                adminTab === 'TURMA'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg shadow-amber-500/20 font-extrabold'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users size={16} className="shrink-0" />
              <span>Visão Geral da Turma ({students.length})</span>
            </button>
            <button
              onClick={() => setAdminTab('MEU_LANCAMENTO')}
              className={`flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                adminTab === 'MEU_LANCAMENTO'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg shadow-amber-500/20 font-extrabold'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserCheck size={16} className="shrink-0" />
              <span>Meu Lançamento Próprio (Admin)</span>
            </button>
          </div>

          <span className="text-xs text-white/40 hidden sm:block font-mono">
            {adminTab === 'TURMA' ? 'Dados consolidados da mentoria' : 'Teste seu funil e metas individuais'}
          </span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. VISÃO DO ADMIN: RESUMO GLOBAL DA TURMA + TABELA       */}
      {/* ======================================================== */}
      {isAdminView && adminTab === 'TURMA' ? (
        <div className="space-y-8">
          {/* Big Numbers Global Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* 1. Leads */}
            <div className="relative rounded-2xl bg-[#0b0e0c] border border-green-500/35 p-5 space-y-3 overflow-hidden shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-green-400">
                  Total de Leads
                </span>
                <div className="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/35 flex items-center justify-center text-green-400">
                  <Users size={20} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-black tracking-tight text-white font-mono">
                  {adminSummary.total_leads.toLocaleString('pt-BR')}
                </div>
                <p className="text-xs text-white/40">Leads captados por toda a turma</p>
              </div>
            </div>

            {/* 2. Reuniões */}
            <div className="relative rounded-2xl bg-[#0b0e0c] border border-emerald-500/35 p-5 space-y-3 overflow-hidden shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  Total de Reuniões
                </span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Calendar size={20} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-black tracking-tight text-white font-mono">
                  {adminSummary.total_meetings.toLocaleString('pt-BR')}
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold border border-emerald-500/35">
                  <Zap size={11} />
                  <span>Conv. Lead → Reunião: {formatPercent(adminSummary.conversion_lead_to_meeting)}</span>
                </div>
              </div>
            </div>

            {/* 3. Vendas Fechadas */}
            <div className="relative rounded-2xl bg-[#0b0e0c] border border-amber-500/20 p-5 space-y-3 overflow-hidden shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
                  Vendas / Cotas
                </span>
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-[#F59E0B]">
                  <CheckCircle2 size={20} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-black tracking-tight text-white font-mono">
                  {adminSummary.total_deals.toLocaleString('pt-BR')}
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 text-[11px] font-semibold border border-amber-500/20">
                  <Zap size={11} />
                  <span>Conv. Reunião → Venda: {formatPercent(adminSummary.conversion_meeting_to_deal)}</span>
                </div>
              </div>
            </div>

            {/* 4. Volume Total Vendido */}
            <div className="relative rounded-2xl bg-[#0b0e0c] border border-emerald-500/20 p-5 space-y-3 overflow-hidden shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                  Volume Vendido (Turma)
                </span>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <TrendingUp size={20} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl lg:text-3xl font-black tracking-tight text-emerald-400 font-mono">
                  {formatCurrency(adminSummary.total_sales)}
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[11px] font-semibold border border-emerald-500/20">
                  <span>Ticket Médio: {formatCurrency(adminSummary.average_ticket)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Meta Total da Turma Progress Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-[#0b0e0c] via-[#111613] to-[#0b0e0c] border border-white/10 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xl">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Trophy size={18} className="text-[#F59E0B]" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white/70">
                  Meta Consolidada da Turma ({monthDisplay})
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                  {formatCurrency(adminSummary.total_sales)}
                </span>
                <span className="text-xs sm:text-sm font-mono text-white/40">
                  de {formatCurrency(adminSummary.total_goal)}
                </span>
              </div>
            </div>

            <div className="w-full md:w-1/2 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono font-bold">
                <span className="text-white/60">Progresso Geral</span>
                <span className={adminSummary.goal_progress_percent >= 100 ? 'text-emerald-400' : 'text-[#F59E0B]'}>
                  {formatPercent(adminSummary.goal_progress_percent)} atingido
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden relative">
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-700 shadow-[0_0_12px_rgba(245,158,11,0.5)]"
                  style={{ width: `${Math.min(100, adminSummary.goal_progress_percent || 0)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Tabela de Resultados por Aluno */}
          <div className="rounded-2xl bg-[#0b0e0c] border border-white/10 overflow-hidden shadow-2xl">
            {/* Table Header & Search Bar */}
            <div className="p-4 sm:p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#111613]/60">
              <div className="space-y-1 min-w-0">
                <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                  <Briefcase size={18} className="text-[#F59E0B] shrink-0" />
                  <span>Desempenho Comercial por Aluno</span>
                </h3>
                <p className="text-xs text-white/50">
                  <span className="md:hidden">Toque em um aluno para ver o funil completo</span>
                  <span className="hidden md:inline">Clique nas colunas para ordenar e acompanhe o funil de cada empresário</span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-64 sm:shrink-0">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    placeholder="Buscar aluno ou e-mail..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white placeholder-white/40 focus:outline-none focus:border-amber-500/50 transition-colors"
                  />
                </div>

                {/* Mobile Sort Bar */}
                <div className="flex md:hidden items-center gap-2">
                  <select
                    value={String(sortField)}
                    onChange={(e) => {
                      setSortField(e.target.value as keyof StudentMetricRow | 'progress_percent');
                      setSortAsc(e.target.value === 'name');
                    }}
                    aria-label="Ordenar por"
                    className="flex-1 px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500/50"
                  >
                    <option value="sales_value">Ordenar: Total Vendido</option>
                    <option value="progress_percent">Ordenar: % da Meta</option>
                    <option value="goal_value">Ordenar: Meta</option>
                    <option value="leads_count">Ordenar: Leads</option>
                    <option value="meetings_count">Ordenar: Reuniões</option>
                    <option value="deals_count">Ordenar: Vendas</option>
                    <option value="name">Ordenar: Nome</option>
                    <option value="updated_at">Ordenar: Atualização</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortAsc(!sortAsc)}
                    className="px-3 py-2 bg-black/40 border border-white/10 rounded-xl text-xs text-white/80 hover:text-white flex items-center gap-1.5 shrink-0"
                    title={sortAsc ? 'Ordem crescente' : 'Ordem decrescente'}
                  >
                    {sortAsc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                    <span>{sortAsc ? 'Cres.' : 'Decr.'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-white/10">
              {filteredStudents.length === 0 ? (
                <div className="py-10 px-4 text-center text-xs text-white/40">
                  Nenhum aluno encontrado para este período.
                </div>
              ) : (
                filteredStudents.map((st) => {
                  const goal = Number(st.goal_value) || 0;
                  const sales = Number(st.sales_value) || 0;
                  const leads = Number(st.leads_count) || 0;
                  const meetings = Number(st.meetings_count) || 0;
                  const deals = Number(st.deals_count) || 0;

                  const convLeadMeeting = leads > 0 ? (meetings / leads) * 100 : 0;
                  const convMeetingDeal = meetings > 0 ? (deals / meetings) * 100 : 0;
                  const progressPct = goal > 0 ? (sales / goal) * 100 : 0;
                  const isGoalBeaten = progressPct >= 100;

                  return (
                    <div
                      key={st.user_id}
                      onClick={() => setSelectedStudentDetail(st)}
                      className="p-4 space-y-3 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold text-amber-400 shrink-0 text-xs">
                            {st.name ? st.name.charAt(0).toUpperCase() : 'A'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-sm text-white truncate">
                              {st.name || 'Aluno'}
                            </div>
                            <div className="text-[11px] text-white/40 truncate font-mono">
                              {st.email}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isGoalBeaten && (
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-extrabold">
                              Batida
                            </span>
                          )}
                          <span className={`text-xs font-mono font-bold ${isGoalBeaten ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {formatPercent(progressPct)}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isGoalBeaten
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              : 'bg-gradient-to-r from-amber-500 to-amber-400'
                          }`}
                          style={{ width: `${Math.min(100, progressPct)}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                        <div className="rounded-lg bg-black/25 border border-white/5 px-2.5 py-2">
                          <div className="text-white/40 text-[10px]">Leads</div>
                          <div className="font-bold text-white mt-0.5">{leads.toLocaleString('pt-BR')}</div>
                        </div>
                        <div className="rounded-lg bg-black/25 border border-white/5 px-2.5 py-2">
                          <div className="text-white/40 text-[10px]">Reuniões</div>
                          <div className="font-bold text-white mt-0.5">
                            {meetings.toLocaleString('pt-BR')}{' '}
                            <span className="text-[10px] text-green-400 font-semibold">({formatPercent(convLeadMeeting)})</span>
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/25 border border-white/5 px-2.5 py-2">
                          <div className="text-white/40 text-[10px]">Vendas / Cotas</div>
                          <div className="font-bold text-amber-400 mt-0.5">
                            {deals.toLocaleString('pt-BR')}{' '}
                            <span className="text-[10px] text-amber-400/80 font-semibold">({formatPercent(convMeetingDeal)})</span>
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/25 border border-white/5 px-2.5 py-2">
                          <div className="text-white/40 text-[10px]">Vendido / Meta</div>
                          <div className="font-bold text-emerald-400 mt-0.5 truncate">
                            {formatCurrency(sales)}
                          </div>
                          <div className="text-[10px] text-white/40 truncate">
                            de {formatCurrency(goal)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-white/40 font-mono pt-0.5">
                        <span>Atualizado: {formatDateTime(st.updated_at)}</span>
                        <span className="text-amber-400/80 font-semibold">Ver detalhes →</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Table Content (Desktop) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-black/30 text-white/60 font-mono uppercase tracking-wider select-none">
                    <th 
                      onClick={() => handleSort('name')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Aluno / E-mail</span>
                        {sortField === 'name' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('leads_count')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Leads</span>
                        {sortField === 'leads_count' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('meetings_count')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Reuniões (% Conv.)</span>
                        {sortField === 'meetings_count' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('deals_count')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Vendas (% Conv.)</span>
                        {sortField === 'deals_count' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('sales_value')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Total Vendido</span>
                        {sortField === 'sales_value' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('goal_value')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Meta do Aluno</span>
                        {sortField === 'goal_value' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('progress_percent')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors min-w-[140px]"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>Caminho Percorrido</span>
                        {sortField === 'progress_percent' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('updated_at')} 
                      className="py-3.5 px-4 font-bold cursor-pointer hover:text-white transition-colors text-right"
                    >
                      <div className="flex items-center gap-1.5 justify-end">
                        <span>Última Atualização</span>
                        {sortField === 'updated_at' ? (sortAsc ? <ArrowUp size={13} /> : <ArrowDown size={13} />) : <ArrowUpDown size={13} className="opacity-40" />}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-white/40">
                        Nenhum aluno encontrado para este período.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st) => {
                      const goal = Number(st.goal_value) || 0;
                      const sales = Number(st.sales_value) || 0;
                      const leads = Number(st.leads_count) || 0;
                      const meetings = Number(st.meetings_count) || 0;
                      const deals = Number(st.deals_count) || 0;

                      const convLeadMeeting = leads > 0 ? (meetings / leads) * 100 : 0;
                      const convMeetingDeal = meetings > 0 ? (deals / meetings) * 100 : 0;
                      const progressPct = goal > 0 ? (sales / goal) * 100 : 0;
                      const isGoalBeaten = progressPct >= 100;

                      return (
                        <tr 
                          key={st.user_id} 
                          onClick={() => setSelectedStudentDetail(st)}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                        >
                          {/* Aluno info */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-bold text-amber-400 shrink-0">
                                {st.name ? st.name.charAt(0).toUpperCase() : 'A'}
                              </div>
                              <div className="truncate max-w-[190px]">
                                <div className="font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                                  {st.name || 'Aluno'}
                                </div>
                                <div className="text-[11px] text-white/40 truncate font-mono">
                                  {st.email}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Leads */}
                          <td className="py-3.5 px-4 font-mono font-bold text-white">
                            {leads.toLocaleString('pt-BR')}
                          </td>

                          {/* Reuniões */}
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-bold text-white">{meetings.toLocaleString('pt-BR')}</div>
                            <div className="text-[10px] text-green-400 font-semibold">
                              {formatPercent(convLeadMeeting)} conv.
                            </div>
                          </td>

                          {/* Vendas */}
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-bold text-amber-400">{deals.toLocaleString('pt-BR')}</div>
                            <div className="text-[10px] text-amber-400/80 font-semibold">
                              {formatPercent(convMeetingDeal)} conv.
                            </div>
                          </td>

                          {/* Total Vendido */}
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                            {formatCurrency(sales)}
                          </td>

                          {/* Meta */}
                          <td className="py-3.5 px-4 font-mono text-white/70">
                            {formatCurrency(goal)}
                          </td>

                          {/* Caminho Percorrido */}
                          <td className="py-3.5 px-4">
                            <div className="space-y-1.5 min-w-[120px]">
                              <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                                <span className={isGoalBeaten ? 'text-emerald-400' : 'text-white/80'}>
                                  {formatPercent(progressPct)}
                                </span>
                                {isGoalBeaten && (
                                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-extrabold">
                                    Batida
                                  </span>
                                )}
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${
                                    isGoalBeaten 
                                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400' 
                                      : 'bg-gradient-to-r from-amber-500 to-amber-400'
                                  }`}
                                  style={{ width: `${Math.min(100, progressPct)}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Última Atualização */}
                          <td className="py-3.5 px-4 text-right text-white/40 font-mono text-[11px]">
                            {formatDateTime(st.updated_at)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ======================================================== */
        /* 2. VISÃO DO ALUNO (PAINEL INDIVIDUAL DO EMPRESÁRIO)      */
        /* ======================================================== */
        <div className="space-y-8">
          {/* AVISO QUANDO ADMIN ESTÁ TESTANDO LANÇAMENTO PESSOAL */}
          {isAdminView && adminTab === 'MEU_LANCAMENTO' && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-amber-300">
              <div className="flex items-start sm:items-center gap-2">
                <HelpCircle size={16} className="text-[#F59E0B] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  Você está visualizando a tela do aluno para o seu próprio perfil de Administrador. Os números inseridos aqui são salvos como seu lançamento pessoal.
                </span>
              </div>
              <button
                onClick={() => setAdminTab('TURMA')}
                className="underline hover:text-white font-bold sm:ml-2 shrink-0"
              >
                Voltar à Turma
              </button>
            </div>
          )}

          {/* CARD PRINCIPAL: BARRA DE META E CAMINHO PERCORRIDO */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-3xl bg-gradient-to-br from-[#0b0e0c] via-[#111613] to-[#070908] border border-amber-500/20 p-5 sm:p-7 space-y-6 shadow-2xl shadow-black/40 overflow-hidden group"
          >
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#F59E0B]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            {/* Header of Goal Card */}
            <div className="flex flex-col gap-5 relative z-10 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]" />
                  <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#F59E0B]">
                    Meta Financeira do Mês ({monthDisplay})
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  Progresso de Crédito Comercial
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  onClick={openGoalModal}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-xs font-bold transition-all"
                >
                  <Target size={14} className="text-[#F59E0B]" />
                  <span>Editar Meta</span>
                </button>

                <button
                  onClick={openUpdateModal}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs shadow-lg shadow-amber-500/25 transition-all active:scale-95"
                >
                  <Plus size={16} />
                  <span>Atualizar Meus Números</span>
                </button>
              </div>
            </div>

            {/* Big Numbers Realizado vs Meta */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 rounded-2xl border border-white/5 bg-black/15 p-4 sm:p-5 relative z-10">
              <div className="space-y-1">
                <span className="text-xs font-mono text-white/50 uppercase tracking-wider">
                  Realizado no Mês
                </span>
                <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                  {formatCurrency(clientMetric.sales_value)}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-mono text-white/50 uppercase tracking-wider">
                  Meta Estabelecida
                </span>
                <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-white font-mono tracking-tight">
                  {formatCurrency(clientMetric.goal_value)}
                </div>
              </div>

              <div className="space-y-1 sm:text-right">
                <span className="text-xs font-mono text-white/50 uppercase tracking-wider">
                  Porcentagem Atingida
                </span>
                <div className={`text-2xl sm:text-3xl lg:text-4xl font-black font-mono tracking-tight ${
                  clientProgressPercent >= 100 ? 'text-emerald-400' : 'text-[#F59E0B]'
                }`}>
                  {formatPercent(clientProgressPercent)}
                </div>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-3 relative z-10 pt-1">
              <div className="h-4 sm:h-5 w-full rounded-full bg-black/60 border border-white/10 p-0.5 overflow-hidden shadow-inner">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, clientProgressPercent)}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className={`h-full rounded-full ${
                    clientProgressPercent >= 100
                      ? 'bg-gradient-to-r from-amber-500 via-emerald-400 to-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                      : 'bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  }`}
                />
              </div>

              {/* Status Message below progress bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-white/60 font-mono gap-1">
                <div>
                  {clientProgressPercent >= 100 ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                      <Trophy size={14} className="text-emerald-400" />
                      🎉 Parabéns! Você atingiu {formatPercent(clientProgressPercent)} da sua meta este mês!
                    </span>
                  ) : clientMetric.goal_value > 0 ? (
                    <span>
                      Faltam <strong className="text-white">{formatCurrency(clientRemainingToGoal)}</strong> para bater sua meta de consórcios.
                    </span>
                  ) : (
                    <span className="text-amber-400/80">
                      💡 Defina sua meta do mês clicando em "Editar Meta" acima.
                    </span>
                  )}
                </div>
                {clientMetric.updated_at && (
                  <div className="text-white/40 text-[11px] flex items-center gap-1">
                    <Clock size={12} />
                    <span>Último lançamento: {formatDateTime(clientMetric.updated_at)}</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* GRID DE MÉTRICAS DO FUNIL (4 CARDS SEGUINDO O DESIGN SYSTEM) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            {/* Card 1: Leads */}
            <motion.div
              whileHover={{ y: -4 }}
              className="rounded-2xl bg-[#0b0e0c] border border-green-500/35 p-4 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl shadow-black/20"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-green-500/15 border border-green-500/35 flex items-center justify-center text-green-400">
                  <Users size={24} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/35">
                  Captação
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-white/50 font-medium">Total de Leads</span>
                <div className="text-3xl font-black text-white font-mono tracking-tight">
                  {clientMetric.leads_count.toLocaleString('pt-BR')}
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 text-[11px] text-white/40 font-mono">
                Contatos qualificados captados
              </div>
            </motion.div>

            {/* Card 2: Reuniões */}
            <motion.div
              whileHover={{ y: -4 }}
              className="rounded-2xl bg-[#0b0e0c] border border-emerald-500/35 p-4 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl shadow-black/20"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Calendar size={24} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Apresentação
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-white/50 font-medium">Reuniões Realizadas</span>
                <div className="text-3xl font-black text-white font-mono tracking-tight">
                  {clientMetric.meetings_count.toLocaleString('pt-BR')}
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-white/40">Conversão Lead → Reunião</span>
                <span className="font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/35">
                  {formatPercent(clientConversionLeadMeeting)}
                </span>
              </div>
            </motion.div>

            {/* Card 3: Vendas Fechadas */}
            <motion.div
              whileHover={{ y: -4 }}
              className="rounded-2xl bg-[#0b0e0c] border border-amber-500/20 p-4 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl shadow-black/20"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-[#F59E0B]">
                  <Award size={24} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Fechamento
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-white/50 font-medium">Vendas / Cotas Fechadas</span>
                <div className="text-3xl font-black text-white font-mono tracking-tight">
                  {clientMetric.deals_count.toLocaleString('pt-BR')}
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-white/40">Conversão Reunião → Venda</span>
                <span className="font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {formatPercent(clientConversionMeetingDeal)}
                </span>
              </div>
            </motion.div>

            {/* Card 4: Volume Vendido */}
            <motion.div
              whileHover={{ y: -4 }}
              className="rounded-2xl bg-[#0b0e0c] border border-emerald-500/20 p-4 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl shadow-black/20"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <DollarSign size={24} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Faturamento
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-white/50 font-medium">Volume Vendido (Crédito)</span>
                <div className="text-2xl font-black text-emerald-400 font-mono tracking-tight truncate">
                  {formatCurrency(clientMetric.sales_value)}
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-white/40">Ticket Médio / Cota</span>
                <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {clientAverageTicket > 0 ? formatCurrency(clientAverageTicket) : 'R$ 0'}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: ATUALIZAR MEUS NÚMEROS (SOMAR OU AJUSTAR TOTAL) */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isUpdateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b0e0c] border border-amber-500/30 rounded-2xl w-full max-w-lg my-auto max-h-[90vh] overflow-y-auto shadow-2xl shadow-black/80"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between bg-[#111613]">
                <div className="min-w-0 pr-2">
                  <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                    <Plus className="text-[#F59E0B] shrink-0" size={20} />
                    <span>Atualizar Números do Mês</span>
                  </h3>
                  <p className="text-xs text-white/50 font-mono mt-0.5">
                    Período selecionado: {monthDisplay}
                  </p>
                </div>
                <button
                  onClick={() => setIsUpdateModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Mode Tabs: SOMAR AO ATUAL vs AJUSTAR TOTAL */}
              <div className="p-3 sm:p-4 bg-black/30 border-b border-white/5 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUpdateMode('INCREMENT');
                    setLeadsInput('');
                    setMeetingsInput('');
                    setDealsInput('');
                    setSalesInput('');
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    updateMode === 'INCREMENT'
                      ? 'bg-amber-500 text-black shadow-md font-extrabold shadow-amber-500/20'
                      : 'bg-white/5 text-white/60 hover:bg-white/10'
                  }`}
                >
                  + Somar ao Atual (Hoje)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUpdateMode('SET');
                    setLeadsInput(String(clientMetric.leads_count || ''));
                    setMeetingsInput(String(clientMetric.meetings_count || ''));
                    setDealsInput(String(clientMetric.deals_count || ''));
                    setSalesInput(String(clientMetric.sales_value || ''));
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    updateMode === 'SET'
                      ? 'bg-amber-500 text-black shadow-md font-extrabold shadow-amber-500/20'
                      : 'bg-white/5 text-white/60 hover:bg-white/10'
                  }`}
                >
                  Corrigir Total do Mês
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveNumbers} className="p-4 sm:p-6 space-y-4">
                <div className="text-xs text-white/50 leading-relaxed">
                  {updateMode === 'INCREMENT' ? (
                    <span>
                      💡 Digite apenas o que você realizou agora (ex: +3 leads, +1 venda). O sistema somará aos seus números atuais automaticamente.
                    </span>
                  ) : (
                    <span>
                      ⚠️ Modo de correção: informe os números totais consolidados do mês caso queira corrigir algum valor anterior.
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  {/* Leads */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono font-bold text-green-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Leads</span>
                      {updateMode === 'INCREMENT' && (
                        <span className="text-[10px] text-white/40">Atual: {clientMetric.leads_count}</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder={updateMode === 'INCREMENT' ? '+ Ex: 5' : String(clientMetric.leads_count)}
                      value={leadsInput}
                      onChange={e => setLeadsInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-green-500/60"
                    />
                  </div>

                  {/* Reuniões */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Reuniões</span>
                      {updateMode === 'INCREMENT' && (
                        <span className="text-[10px] text-white/40">Atual: {clientMetric.meetings_count}</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder={updateMode === 'INCREMENT' ? '+ Ex: 1' : String(clientMetric.meetings_count)}
                      value={meetingsInput}
                      onChange={e => setMeetingsInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>

                  {/* Vendas Fechadas */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Vendas / Cotas</span>
                      {updateMode === 'INCREMENT' && (
                        <span className="text-[10px] text-white/40">Atual: {clientMetric.deals_count}</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder={updateMode === 'INCREMENT' ? '+ Ex: 1' : String(clientMetric.deals_count)}
                      value={dealsInput}
                      onChange={e => setDealsInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-amber-500/50"
                    />
                  </div>

                  {/* Volume Vendido */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Volume (R$)</span>
                      {updateMode === 'INCREMENT' && (
                        <span className="text-[10px] text-white/40">Atual: {formatCurrency(clientMetric.sales_value)}</span>
                      )}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder={updateMode === 'INCREMENT' ? '+ Ex: 150000' : String(clientMetric.sales_value)}
                      value={salesInput}
                      onChange={e => setSalesInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/40 border border-white/10 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsUpdateModalOpen(false)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl text-xs font-semibold text-white/60 hover:text-white hover:bg-white/5 transition-colors text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} />
                        <span>Confirmar Lançamento</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* MODAL 2: EDITAR META DO MÊS                              */}
      {/* ======================================================== */}
      <AnimatePresence>
        {isGoalModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b0e0c] border border-amber-500/30 rounded-2xl w-full max-w-md my-auto max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between bg-[#111613]">
                <div className="min-w-0 pr-2">
                  <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                    <Target className="text-[#F59E0B] shrink-0" size={20} />
                    <span>Definir Meta Mensal (R$)</span>
                  </h3>
                  <p className="text-xs text-white/50 font-mono mt-0.5">
                    {monthDisplay}
                  </p>
                </div>
                <button
                  onClick={() => setIsGoalModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveGoal} className="p-4 sm:p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-mono font-bold uppercase tracking-wider text-white/70">
                    Meta de Vendas / Crédito em R$
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-white/50 text-sm">
                      R$
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      placeholder="Ex: 1000000"
                      value={goalInput}
                      onChange={e => setGoalInput(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 bg-black/40 border border-white/10 rounded-xl text-base sm:text-lg font-black text-white font-mono focus:outline-none focus:border-amber-500/50"
                    />
                  </div>
                  <p className="text-[11px] text-white/40">
                    Exemplo: 1000000 para R$ 1.000.000,00 de cota/crédito comercial.
                  </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsGoalModalOpen(false)}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl text-xs font-semibold text-white/60 hover:text-white hover:bg-white/5 transition-colors text-center"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} />
                        <span>Salvar Meta</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================================== */}
      {/* MODAL 3: DETALHES DO ALUNO SELECIONADO (ADMIN VIEW)      */}
      {/* ======================================================== */}
      <AnimatePresence>
        {selectedStudentDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0b0e0c] border border-white/10 rounded-2xl w-full max-w-xl my-auto max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between gap-2 bg-[#111613]">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center font-bold text-amber-400 text-lg">
                    {selectedStudentDetail.name?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base sm:text-lg font-black text-white truncate">
                      {selectedStudentDetail.name}
                    </h3>
                    <p className="text-xs text-white/50 font-mono truncate">
                      {selectedStudentDetail.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudentDetail(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                {/* Meta & Realizado */}
                <div className="rounded-xl bg-black/30 border border-white/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-mono text-white/40 uppercase">Realizado vs Meta</span>
                    <div className="text-lg sm:text-xl font-bold font-mono text-emerald-400 break-words">
                      {formatCurrency(selectedStudentDetail.sales_value)}
                      <span className="text-xs text-white/40 font-normal"> / {formatCurrency(selectedStudentDetail.goal_value)}</span>
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <span className="text-[11px] font-mono text-white/40 uppercase">Atingimento</span>
                    <div className="text-lg sm:text-xl font-bold font-mono text-amber-400">
                      {selectedStudentDetail.goal_value > 0 
                        ? formatPercent((Number(selectedStudentDetail.sales_value) / Number(selectedStudentDetail.goal_value)) * 100)
                        : '0,0%'}
                    </div>
                  </div>
                </div>

                {/* Funnel 4 Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-1">
                    <span className="text-xs text-green-400 font-mono font-bold">1. LEADS</span>
                    <div className="text-2xl font-black text-white font-mono">
                      {selectedStudentDetail.leads_count}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-1">
                    <span className="text-xs text-emerald-400 font-mono font-bold">2. REUNIÕES</span>
                    <div className="text-2xl font-black text-white font-mono">
                      {selectedStudentDetail.meetings_count}
                    </div>
                    <div className="text-[10px] text-emerald-400/80 font-mono">
                      Conv. {selectedStudentDetail.leads_count > 0 ? formatPercent((selectedStudentDetail.meetings_count / selectedStudentDetail.leads_count) * 100) : '0%'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-1">
                    <span className="text-xs text-amber-400 font-mono font-bold">3. VENDAS</span>
                    <div className="text-2xl font-black text-white font-mono">
                      {selectedStudentDetail.deals_count}
                    </div>
                    <div className="text-[10px] text-amber-400/80 font-mono">
                      Conv. {selectedStudentDetail.meetings_count > 0 ? formatPercent((selectedStudentDetail.deals_count / selectedStudentDetail.meetings_count) * 100) : '0%'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-1">
                    <span className="text-xs text-emerald-400 font-mono font-bold">4. TICKET MÉDIO</span>
                    <div className="text-xl font-black text-white font-mono truncate">
                      {selectedStudentDetail.deals_count > 0 
                        ? formatCurrency(selectedStudentDetail.sales_value / selectedStudentDetail.deals_count) 
                        : 'R$ 0'}
                    </div>
                  </div>
                </div>

                <div className="text-right text-[11px] text-white/40 font-mono">
                  Última atualização: {formatDateTime(selectedStudentDetail.updated_at)}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

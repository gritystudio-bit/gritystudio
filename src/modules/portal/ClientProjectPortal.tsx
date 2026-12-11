import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarRange,
  CheckCircle2,
  Clock,
  Diamond,
  Kanban,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { brandConfig } from '../../config/loader';
import { projectsConfig } from '../../config/extendedLoader';
import { fetchSharedProjectPortal } from '../../services/projectPortalService';
import type { SharedProjectPortalPayload } from '../../types/domain';
import { BrandLogo } from '../../components/BrandLogo';
import { ProjectGanttChart } from '../projects/ProjectGanttChart';
import { ClientPortalKanban } from './ClientPortalKanban';
import { ClientPortalMilestonesHours } from './ClientPortalMilestonesHours';

type PortalTab = 'overview' | 'kanban' | 'gantt';

interface ClientProjectPortalProps {
  token: string | null;
  onGoToSite: () => void;
}

export function ClientProjectPortal({ token, onGoToSite }: ClientProjectPortalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<SharedProjectPortalPayload | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');

  const loadPortal = useCallback(async () => {
    if (!token) {
      setPayload(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSharedProjectPortal(token);
      setPayload(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar acompanhamento do projeto.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  const metrics = useMemo(() => {
    const tasks = payload?.tasks ?? [];
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'done').length;
    const totalMilestones = tasks.filter((t) => t.is_milestone).length;
    const doneMilestones = tasks.filter((t) => t.is_milestone && t.status === 'done').length;
    const estimatedHours = tasks.reduce((s, t) => s + t.estimated_hours, 0);
    const actualHours = tasks.reduce((s, t) => s + t.actual_hours, 0);
    const avgProgress =
      totalTasks > 0
        ? Math.round(tasks.reduce((s, t) => s + t.progress_pct, 0) / totalTasks)
        : 0;
    return {
      totalTasks,
      completedTasks,
      totalMilestones,
      doneMilestones,
      estimatedHours,
      actualHours,
      avgProgress,
    };
  }, [payload]);

  const statusMeta = useMemo(() => {
    if (!payload) return null;
    return (
      projectsConfig.projectStatuses.find((s) => s.id === payload.project.status) ?? null
    );
  }, [payload]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F5] text-[#171717]">
      <header className="bg-[#101010] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button type="button" onClick={onGoToSite} className="cursor-pointer">
            <BrandLogo variant="dark" className="h-9 w-auto" />
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-display font-bold text-[#FF7A00]">
              <Lock className="w-3 h-3" />
              Portal do Cliente · Somente Leitura
            </span>
            <button
              type="button"
              onClick={() => void loadPortal()}
              title="Atualizar dados do projeto"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="rounded-2xl bg-white border border-[#DEDEDB] p-14 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-[#FF7A00] animate-spin mx-auto" />
            <p className="text-sm font-display font-bold text-[#171717]">
              Carregando acompanhamento do projeto...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-6 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h1 className="text-sm font-display font-bold text-red-900">
                  Erro ao carregar acompanhamento
                </h1>
                <p className="text-xs text-red-800 mt-1">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadPortal()}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-display font-bold cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : !payload ? (
          <div className="max-w-lg mx-auto rounded-2xl bg-white border border-[#DEDEDB] p-10 text-center space-y-4">
            <Lock className="w-9 h-9 text-[#FF7A00] mx-auto" />
            <h1 className="text-lg font-display font-extrabold text-[#171717]">
              Link de acompanhamento indisponível
            </h1>
            <p className="text-xs text-[#6E6E6E] leading-relaxed">
              Este endereço é inválido ou teve o acesso revogado pela equipe da Grity Studio.
              Solicite um novo link exclusivo ao gestor do seu projeto.
            </p>
            <button
              type="button"
              onClick={onGoToSite}
              className="px-5 py-2.5 rounded-xl bg-[#101010] text-white text-xs font-display font-bold cursor-pointer"
            >
              Ir para o site da Grity Studio
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl bg-[#101010] text-white p-6 sm:p-7 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-[11px] font-display font-extrabold uppercase tracking-[2px] text-[#FF7A00]">
                  {payload.project.client_name} · {payload.project.code}
                </div>
                <h1 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight">
                  {payload.project.name}
                </h1>
                {payload.project.description && (
                  <p className="text-xs text-neutral-300 max-w-2xl leading-relaxed">
                    {payload.project.description}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5 text-xs text-neutral-300">
                {statusMeta && (
                  <span
                    className={`px-3 py-1 rounded-full border text-[11px] font-bold ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                )}
                <span>
                  Período: <strong className="text-white">{payload.project.start_date}</strong> até{' '}
                  <strong className="text-white">{payload.project.due_date}</strong>
                </span>
                {payload.project.manager_name && (
                  <span>
                    Gestor: <strong className="text-white">{payload.project.manager_name}</strong>
                  </span>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white border border-[#DEDEDB] p-5">
                <div className="text-[11px] uppercase tracking-wider text-[#6E6E6E]">
                  Progresso Geral
                </div>
                <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
                  {metrics.avgProgress}%
                </div>
                <div className="mt-2.5 h-2 rounded-full bg-[#E8E8E8] overflow-hidden">
                  <div
                    className="h-full bg-[#FF7A00]"
                    style={{ width: `${metrics.avgProgress}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#DEDEDB] p-5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
                  <span>Atividades Entregues</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
                  {metrics.completedTasks} / {metrics.totalTasks}
                </div>
                <p className="mt-1 text-[11px] text-[#6E6E6E]">Entregas concluídas do escopo</p>
              </div>

              <div className="rounded-2xl bg-white border border-[#DEDEDB] p-5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
                  <span>Marcos de Entrega</span>
                  <Diamond className="w-4 h-4 text-[#FF7A00]" />
                </div>
                <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
                  {metrics.doneMilestones} / {metrics.totalMilestones}
                </div>
                <p className="mt-1 text-[11px] text-[#6E6E6E]">Marcos principais validados</p>
              </div>

              <div className="rounded-2xl bg-white border border-[#DEDEDB] p-5">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#6E6E6E]">
                  <span>Controle de Horas</span>
                  <Clock className="w-4 h-4 text-[#FF7A00]" />
                </div>
                <div className="mt-2 font-display font-extrabold text-2xl text-[#171717]">
                  {metrics.actualHours}h{' '}
                  <span className="text-sm font-semibold text-[#6E6E6E]">
                    / {payload.project.budget_hours || metrics.estimatedHours}h
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#6E6E6E]">Realizado vs. previsto no escopo</p>
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-[#DEDEDB] w-fit">
              {[
                { id: 'overview' as const, label: 'Marcos & Horas', Icon: Diamond },
                { id: 'kanban' as const, label: 'Quadro Kanban', Icon: Kanban },
                { id: 'gantt' as const, label: 'Cronograma Gantt', Icon: CalendarRange },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-4 py-2 rounded-xl text-xs font-display font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    activeTab === id
                      ? 'bg-[#101010] text-white'
                      : 'text-[#6E6E6E] hover:text-[#171717]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#FF7A00]" />
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && <ClientPortalMilestonesHours tasks={payload.tasks} />}
            {activeTab === 'kanban' && <ClientPortalKanban tasks={payload.tasks} />}
            {activeTab === 'gantt' && (
              <ProjectGanttChart project={payload.project} tasks={payload.tasks} readOnly />
            )}
          </div>
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-2xl bg-[#101010] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <strong className="font-display font-extrabold text-[#FF7A00]">
            {brandConfig.name}
          </strong>
          <span className="text-neutral-400">
            Acompanhamento exclusivo do projeto · Acesso restrito ao cliente
          </span>
        </div>
      </footer>
    </div>
  );
}

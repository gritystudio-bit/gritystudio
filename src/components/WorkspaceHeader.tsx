import {
  Calculator,
  FileSignature,
  FileText,
  FolderKanban,
  Globe,
  LogOut,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type ActiveTab =
  | 'pricing'
  | 'proposal'
  | 'contract'
  | 'projects'
  | 'clients'
  | 'settings';

interface WorkspaceHeaderProps {
  activeTab: ActiveTab;
  userEmail: string;
  loadingData: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onResetToServiceLine: () => void;
  onRefresh: () => void;
  onGoToSite: () => void;
  onSignOut: () => void;
}

export function WorkspaceHeader({
  activeTab,
  userEmail,
  loadingData,
  onSelectTab,
  onResetToServiceLine,
  onRefresh,
  onGoToSite,
  onSignOut,
}: WorkspaceHeaderProps) {
  const navItems: Array<{ id: ActiveTab; label: string; Icon: typeof Calculator }> = [
    { id: 'pricing', label: '1. Precificação', Icon: Calculator },
    { id: 'proposal', label: '2. Proposta', Icon: FileText },
    { id: 'contract', label: '3. Contrato', Icon: FileSignature },
    { id: 'projects', label: '4. Projetos', Icon: FolderKanban },
    { id: 'clients', label: 'Clientes', Icon: Users },
    { id: 'settings', label: 'Configurações', Icon: Settings },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-[#101010]/95 backdrop-blur border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            type="button"
            onClick={onResetToServiceLine}
            className="cursor-pointer"
            title="Voltar à seleção de frente"
          >
            <BrandLogo variant="dark" className="h-9 w-auto" />
          </button>

          <div className="hidden md:block h-6 w-px bg-white/15" />

          <nav className="flex items-center gap-1 flex-wrap" aria-label="Módulos da plataforma">
            {navItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  activeTab === id
                    ? 'bg-[#FF7A00] text-white'
                    : 'text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden xl:inline text-[11px] text-neutral-400">{userEmail}</span>
          <button
            type="button"
            onClick={onGoToSite}
            title="Abrir página institucional"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            title="Recarregar dados"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}

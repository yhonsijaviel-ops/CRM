import {
  LayoutDashboard,
  ReceiptText,
  Flame,
  Users,
  Boxes,
  LogOut,
  SlidersHorizontal,
  X,
  FolderArchive,
} from 'lucide-react';
import { CrmView, StandProfile } from '../types/crm';

interface SidebarProps {
  activeView: CrmView;
  onSelectView: (view: CrmView) => void;
  stand: StandProfile | null;
  userEmail: string | null;
  onOpenSettings: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: CrmView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'pedidos', label: 'Pedidos y Ventas', icon: ReceiptText },
  { id: 'combos', label: 'Combos Rentables', icon: Flame },
  { id: 'clientes', label: 'Clientes y Promos', icon: Users },
  { id: 'inventario', label: 'Inventario Pico', icon: Boxes },
];

export function Sidebar({
  activeView,
  onSelectView,
  stand,
  userEmail,
  onOpenSettings,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex flex-col h-full bg-white border-r border-zinc-200 w-64 shrink-0">
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200">
        <span className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
          BrasaCRM
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Cerrar menú"
          className="lg:hidden p-2 text-zinc-500 hover:text-zinc-900 rounded-md cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-zinc-200">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-zinc-900 truncate">
              {stand?.name || 'Mi Puesto'}
            </p>
            <p className="text-xs text-zinc-500 truncate mt-0.5">
              Moneda {stand?.currency === 'DOP' || !stand?.currency ? 'DOP (RD$)' : stand.currency} · Meta diaria
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configurar puesto"
            className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-orange-50 text-orange-700'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-orange-600' : 'text-zinc-400'}`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-200 space-y-2">
        {userEmail && (
          <p className="text-xs text-zinc-500 truncate px-1">{userEmail}</p>
        )}
        <a
          href="/brasacrm-github.zip"
          download="brasacrm-github.zip"
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200/70 rounded-lg transition-colors whitespace-nowrap"
        >
          <FolderArchive className="w-4 h-4 text-orange-600 shrink-0" />
          <span>Descargar Proyecto (ZIP)</span>
        </a>
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 text-zinc-400 shrink-0" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex h-screen sticky top-0 shrink-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full">{content}</aside>
        </div>
      )}
    </>
  );
}

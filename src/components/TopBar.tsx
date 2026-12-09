import { Menu, Plus } from 'lucide-react';
import { CrmView, StandProfile } from '../types/crm';

interface TopBarProps {
  activeView: CrmView;
  stand: StandProfile | null;
  todayOrderCount: number;
  onOpenMobileMenu: () => void;
  onNewOrder: () => void;
}

const VIEW_TITLES: Record<CrmView, string> = {
  resumen: 'Resumen Operativo',
  pedidos: 'Pedidos y Ventas',
  combos: 'Combos Rentables',
  clientes: 'Clientes y Promos',
  inventario: 'Inventario Pico',
};

export function TopBar({
  activeView,
  stand,
  todayOrderCount,
  onOpenMobileMenu,
  onNewOrder,
}: TopBarProps) {
  const todayLabel = new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <header className="h-16 bg-white border-b border-zinc-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú"
          className="lg:hidden p-2 text-zinc-600 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-zinc-400 truncate">
            {stand?.name || 'Puesto'}
          </span>
          <span className="hidden sm:inline text-zinc-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-zinc-900 truncate">
            {VIEW_TITLES[activeView]}
          </h1>
          <span className="hidden md:inline text-zinc-300" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-xs text-zinc-500 capitalize whitespace-nowrap tabular-nums">
            {todayLabel} · {todayOrderCount} pedidos hoy
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onNewOrder}
        className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Plus className="w-4 h-4" />
        <span>Nuevo Pedido</span>
      </button>
    </header>
  );
}

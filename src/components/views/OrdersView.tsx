import { useMemo, useState } from 'react';
import { Search, CheckCircle2, Clock, XCircle, ChefHat, Plus } from 'lucide-react';
import {
  CurrencyCode,
  OrderRecord,
  OrderStatus,
  formatMoney,
  getTodayDateKey,
} from '../../types/crm';

interface OrdersViewProps {
  orders: OrderRecord[];
  currency: CurrencyCode;
  onNewOrder: () => void;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
}

export function OrdersView({
  orders,
  currency,
  onNewOrder,
  onUpdateStatus,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'Todos' | OrderStatus>('Todos');
  const [dateFilter, setDateFilter] = useState<string>(getTodayDateKey());
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (dateFilter && o.dateKey !== dateFilter) return false;
      if (statusFilter !== 'Todos' && o.status !== statusFilter) return false;
      if (q) {
        const matches =
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.itemsSummary.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [orders, dateFilter, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const valid = filteredOrders.filter((o) => o.status !== 'Cancelado');
    const totalSales = valid.reduce((s, o) => s + o.totalAmount, 0);
    const totalProfit = valid.reduce((s, o) => s + (o.totalAmount - o.totalCost), 0);
    return { count: valid.length, totalSales, totalProfit };
  }, [filteredOrders]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await onUpdateStatus(orderId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const renderStatus = (status: OrderStatus) => {
    switch (status) {
      case 'Pendiente':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            Pendiente
          </span>
        );
      case 'Preparando':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
            <ChefHat className="w-3.5 h-3.5" />
            Preparando
          </span>
        );
      case 'Entregado':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Entregado
          </span>
        );
      case 'Cancelado':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <XCircle className="w-3.5 h-3.5" />
            Cancelado
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-zinc-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {(['Todos', 'Pendiente', 'Preparando', 'Entregado', 'Cancelado'] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {tab}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar pedido o cliente..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filtrar por fecha"
            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-800"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer whitespace-nowrap"
            >
              Ver todas las fechas
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <span className="text-xs text-zinc-500">Pedidos válidos filtrados</span>
          <p className="font-mono text-xl font-bold text-zinc-900 tabular-nums mt-0.5">
            {summary.count}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <span className="text-xs text-zinc-500">Ingreso acumulado</span>
          <p className="font-mono text-xl font-bold text-zinc-900 tabular-nums mt-0.5">
            {formatMoney(summary.totalSales, currency)}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <span className="text-xs text-zinc-500">Utilidad neta</span>
          <p className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
            {formatMoney(summary.totalProfit, currency)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-zinc-600">
              No hay pedidos registrados con los filtros seleccionados.
            </p>
            <button
              type="button"
              onClick={onNewOrder}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registrar Pedido
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4">Cliente y Detalle</th>
                  <th className="py-3 px-4">Pago · Canal</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {filteredOrders.map((order) => {
                  const isTerminal =
                    order.status === 'Entregado' || order.status === 'Cancelado';
                  return (
                    <tr key={order.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <p className="font-mono font-semibold text-zinc-900 tabular-nums">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-zinc-500 font-mono tabular-nums">
                          {order.dateKey} · {String(order.hourSlot).padStart(2, '0')}:00
                        </p>
                      </td>
                      <td className="py-3 px-4 align-top min-w-[220px]">
                        <p className="font-medium text-zinc-900">{order.customerName}</p>
                        <p className="text-xs text-zinc-600 mt-0.5">{order.itemsSummary}</p>
                        {order.promoCode && (
                          <p className="text-xs text-emerald-700 mt-0.5 font-mono">
                            Promo {order.promoCode} (-{formatMoney(order.discountAmount, currency)})
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-xs text-zinc-600">
                        <p className="font-medium text-zinc-800 whitespace-nowrap">
                          {order.paymentMethod} · {order.channel}
                        </p>
                        {order.paymentSplits && order.paymentSplits.length > 1 && (
                          <p className="text-[11px] font-mono text-zinc-500 mt-0.5 tabular-nums">
                            {order.paymentSplits
                              .map((s) => `${s.method} ${formatMoney(s.amount, currency)}`)
                              .join(' + ')}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        {renderStatus(order.status)}
                      </td>
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <p className="font-mono font-semibold text-zinc-900 tabular-nums">
                          {formatMoney(order.totalAmount, currency)}
                        </p>
                        <p className="text-xs font-mono text-emerald-700 tabular-nums">
                          +{formatMoney(order.totalAmount - order.totalCost, currency)}
                        </p>
                      </td>
                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        {isTerminal ? (
                          <span className="text-xs text-zinc-400">Cerrado</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {order.status === 'Pendiente' && (
                              <button
                                type="button"
                                disabled={updatingId === order.id}
                                onClick={() => handleStatusChange(order.id, 'Preparando')}
                                className="px-2.5 py-1.5 text-xs font-medium bg-zinc-900 text-white rounded-md hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                              >
                                Preparar
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => handleStatusChange(order.id, 'Entregado')}
                              className="px-2.5 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                            >
                              Entregar
                            </button>
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => handleStatusChange(order.id, 'Cancelado')}
                              className="px-2.5 py-1.5 text-xs font-medium border border-zinc-200 text-zinc-600 rounded-md hover:bg-zinc-100 cursor-pointer disabled:opacity-50"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

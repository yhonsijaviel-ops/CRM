import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Download,
  Flame,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  ComboItem,
  CrmView,
  CurrencyCode,
  Customer,
  InventoryItem,
  OrderRecord,
  Promotion,
  StandProfile,
  formatMoney,
  getTodayDateKey,
} from '../../types/crm';
import { FoodImage } from '../FoodImage';

interface DashboardViewProps {
  stand: StandProfile | null;
  orders: OrderRecord[];
  combos: ComboItem[];
  customers: Customer[];
  promotions: Promotion[];
  inventory: InventoryItem[];
  loading: boolean;
  onNewOrder: () => void;
  onNavigate: (view: CrmView) => void;
  onSeedSample: () => Promise<void>;
}

export function DashboardView({
  stand,
  orders,
  combos,
  customers,
  promotions,
  inventory,
  loading,
  onNewOrder,
  onNavigate,
  onSeedSample,
}: DashboardViewProps) {
  const [seeding, setSeeding] = useState(false);
  const currency: CurrencyCode = stand?.currency || 'DOP';
  const todayKey = getTodayDateKey();

  const todayOrders = useMemo(
    () => orders.filter((o) => o.dateKey === todayKey && o.status !== 'Cancelado'),
    [orders, todayKey],
  );

  const metrics = useMemo(() => {
    const revenue = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const cost = todayOrders.reduce((sum, o) => sum + o.totalCost, 0);
    const profit = revenue - cost;
    const marginPct = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    const avgTicket = todayOrders.length > 0 ? revenue / todayOrders.length : 0;

    const hourBuckets: Record<number, { revenue: number; count: number }> = {};
    for (let h = 11; h <= 23; h++) {
      hourBuckets[h] = { revenue: 0, count: 0 };
    }
    for (const ord of todayOrders) {
      const h = Math.min(23, Math.max(11, ord.hourSlot));
      if (!hourBuckets[h]) hourBuckets[h] = { revenue: 0, count: 0 };
      hourBuckets[h].revenue += ord.totalAmount;
      hourBuckets[h].count += 1;
    }

    let peakHour = 20;
    let peakRevenue = 0;
    Object.entries(hourBuckets).forEach(([hr, data]) => {
      if (data.revenue > peakRevenue) {
        peakRevenue = data.revenue;
        peakHour = Number(hr);
      }
    });

    const paymentBreakdown = {
      Efectivo: 0,
      Tarjeta: 0,
      Transferencia: 0,
      'Pago Móvil': 0,
    };
    for (const ord of todayOrders) {
      if (ord.paymentSplits && ord.paymentSplits.length > 0) {
        for (const split of ord.paymentSplits) {
          paymentBreakdown[split.method] = (paymentBreakdown[split.method] || 0) + split.amount;
        }
      } else if (ord.paymentMethod !== 'Mixto') {
        paymentBreakdown[ord.paymentMethod] =
          (paymentBreakdown[ord.paymentMethod] || 0) + ord.totalAmount;
      } else {
        paymentBreakdown.Efectivo += ord.totalAmount;
      }
    }

    return {
      revenue,
      profit,
      marginPct,
      avgTicket,
      orderCount: todayOrders.length,
      hourBuckets,
      peakHour,
      peakRevenue,
      paymentBreakdown,
    };
  }, [todayOrders]);

  const topCombos = useMemo(() => {
    const stats: Record<
      string,
      { units: number; revenue: number; profit: number }
    > = {};

    for (const ord of orders.filter((o) => o.status !== 'Cancelado')) {
      for (const item of ord.items) {
        if (!stats[item.comboId]) {
          stats[item.comboId] = { units: 0, revenue: 0, profit: 0 };
        }
        stats[item.comboId].units += item.qty;
        stats[item.comboId].revenue += item.unitPrice * item.qty;
        stats[item.comboId].profit += (item.unitPrice - item.unitCost) * item.qty;
      }
    }

    return combos
      .map((combo) => {
        const s = stats[combo.id] || { units: 0, revenue: 0, profit: 0 };
        const unitMarginPct =
          combo.price > 0
            ? Math.round(((combo.price - combo.cost) / combo.price) * 100)
            : 0;
        return {
          ...combo,
          units: s.units,
          revenue: s.revenue,
          profit: s.profit,
          unitMarginPct,
        };
      })
      .sort((a, b) => b.profit - a.profit || b.unitMarginPct - a.unitMarginPct)
      .slice(0, 4);
  }, [combos, orders]);

  const lowStockItems = useMemo(() => {
    return inventory
      .map((item) => {
        const peakHoursLeft =
          item.peakDemandPerHour > 0
            ? item.currentStock / item.peakDemandPerHour
            : 99;
        return { ...item, peakHoursLeft };
      })
      .sort((a, b) => a.peakHoursLeft - b.peakHoursLeft)
      .slice(0, 4);
  }, [inventory]);

  const dailyGoal = stand?.dailyGoal || 18000;
  const goalProgress = Math.min(100, Math.round((metrics.revenue / Math.max(1, dailyGoal)) * 100));
  const maxHourRev = Math.max(
    1,
    ...Object.values(metrics.hourBuckets).map((b) => b.revenue),
  );

  const exportDailyCsv = () => {
    const header = 'Pedido,Fecha,Hora,Cliente,Resumen,MetodoPago,Canal,Estado,Total,Costo,Utilidad\n';
    const rows = todayOrders
      .map((o) =>
        [
          o.orderNumber,
          o.dateKey,
          `${String(o.hourSlot).padStart(2, '0')}:00`,
          `"${o.customerName.replace(/"/g, '""')}"`,
          `"${o.itemsSummary.replace(/"/g, '""')}"`,
          o.paymentMethod,
          o.channel,
          o.status,
          o.totalAmount.toFixed(2),
          o.totalCost.toFixed(2),
          (o.totalAmount - o.totalCost).toFixed(2),
        ].join(','),
      )
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cierre-brasacrm-${todayKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportFullBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stand: stand
        ? {
            name: stand.name,
            currency: stand.currency,
            dailyGoal: stand.dailyGoal,
          }
        : null,
      combos: combos.map(({ id, name, category, price, cost, imageKey, active }) => ({
        id,
        name,
        category,
        price,
        cost,
        imageKey,
        active,
      })),
      customers: customers.map(
        ({ id, name, phone, favoriteCombo, preferences, visitsCount, totalSpent, loyaltyTier }) => ({
          id,
          name,
          phone,
          favoriteCombo,
          preferences,
          visitsCount,
          totalSpent,
          loyaltyTier,
        }),
      ),
      promotions: promotions.map(
        ({ id, title, code, discountPercent, targetTier, active, redemptions }) => ({
          id,
          title,
          code,
          discountPercent,
          targetTier,
          active,
          redemptions,
        }),
      ),
      inventory: inventory.map(
        ({ id, name, unit, currentStock, minStock, peakDemandPerHour, supplier }) => ({
          id,
          name,
          unit,
          currentStock,
          minStock,
          peakDemandPerHour,
          supplier,
        }),
      ),
      orders: orders.map(
        ({
          id,
          orderNumber,
          customerName,
          itemsSummary,
          items,
          totalAmount,
          totalCost,
          discountAmount,
          promoCode,
          paymentMethod,
          paymentSplits,
          channel,
          status,
          hourSlot,
          dateKey,
        }) => ({
          id,
          orderNumber,
          customerName,
          itemsSummary,
          items,
          totalAmount,
          totalCost,
          discountAmount,
          promoCode,
          paymentMethod,
          paymentSplits,
          channel,
          status,
          hourSlot,
          dateKey,
        }),
      ),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `brasacrm-respaldo-${todayKey}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSample();
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 bg-white border border-zinc-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const isEmptyWorkspace = orders.length === 0 && combos.length === 0;

  return (
    <div className="space-y-6">
      <section className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-3xl space-y-2">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>Seguimiento Diario</span>
            <span aria-hidden="true">·</span>
            <span>Meta {formatMoney(dailyGoal, currency)}</span>
            <span aria-hidden="true">·</span>
            <span>{customers.length} clientes registrados</span>
          </div>
          <p className="text-sm text-zinc-700 leading-relaxed">
            Centraliza en un solo lugar el seguimiento diario de tus ventas, identifica tus combos más rentables, fideliza a tus clientes frecuentes con promociones y optimiza tu inventario según las horas pico sin cuentas manuales al cierre de la jornada.
          </p>
        </div>

        <div className="w-full lg:w-72 shrink-0 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-600">Avance de meta diaria</span>
            <span className="font-mono font-semibold text-zinc-900 tabular-nums">
              {goalProgress}%
            </span>
          </div>
          <div className="h-2.5 w-full bg-zinc-100 rounded-md overflow-hidden">
            <div
              className="h-full bg-orange-600 transition-all duration-300"
              style={{ width: `${goalProgress}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500 tabular-nums">
            {formatMoney(metrics.revenue, currency)} de {formatMoney(dailyGoal, currency)}
          </p>
        </div>
      </section>

      {isEmptyWorkspace && (
        <section className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-xl space-y-1.5">
              <h2 className="font-display text-lg font-semibold text-zinc-900">
                Agrega tu menú de comida rápida para comenzar a vender
              </h2>
              <p className="text-sm text-zinc-600">
                Carga al instante hamburguesas, hot dogs, pollo crujiente, papas fritas y bebidas con costos y márgenes listos, o arma tu catálogo desde cero.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding || stand?.seeded}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Cargando menú...' : 'Cargar Menú y Datos de Ejemplo'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('combos')}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-200 bg-white text-zinc-900 text-sm font-semibold rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Ver Catálogo Completo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-zinc-100">
            {[
              { key: 'burger' as const, label: 'Hamburguesas' },
              { key: 'hotdog' as const, label: 'Hot Dogs' },
              { key: 'pollo' as const, label: 'Pollo Crujiente' },
              { key: 'papas' as const, label: 'Papas y Aros' },
              { key: 'bebida' as const, label: 'Bebidas y Malteadas' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate('combos')}
                className="group text-left border border-zinc-200 rounded-lg overflow-hidden bg-zinc-50 hover:border-orange-300 transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <FoodImage imageKey={item.key} alt={item.label} className="w-full h-full" />
                </div>
                <p className="px-2.5 py-2 text-xs font-semibold text-zinc-800 truncate">
                  {item.label}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-500">Ventas de Hoy</span>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            {formatMoney(metrics.revenue, currency)}
          </p>
          <p className="text-xs text-zinc-600 tabular-nums">
            {metrics.orderCount} pedidos válidos en la jornada
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-500">Utilidad Neta Hoy</span>
          <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatMoney(metrics.profit, currency)}
          </p>
          <p className="text-xs text-zinc-600 tabular-nums">
            Margen operativo promedio del {metrics.marginPct}%
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-500">Ticket Promedio</span>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            {formatMoney(metrics.avgTicket, currency)}
          </p>
          <p className="text-xs text-zinc-600">
            Ingreso medio por cada pedido atendido
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-500">Hora Pico Registrada</span>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            {metrics.peakRevenue > 0
              ? `${String(metrics.peakHour).padStart(2, '0')}:00`
              : '—'}
          </p>
          <p className="text-xs text-zinc-600 tabular-nums">
            {metrics.peakRevenue > 0
              ? `${formatMoney(metrics.peakRevenue, currency)} facturados en esa hora`
              : 'Sin ventas registradas hoy'}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Ritmo de Ventas por Hora (Horas Pico)
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Identifica los momentos de mayor demanda para anticipar preparación e insumos
              </p>
            </div>
            <Clock className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>

          <div className="grid grid-cols-13 gap-1.5 sm:gap-2 items-end h-44 pt-4">
            {Object.entries(metrics.hourBuckets).map(([hrStr, bucket]) => {
              const hr = Number(hrStr);
              const pct = bucket.revenue > 0 ? Math.max(8, Math.round((bucket.revenue / maxHourRev) * 100)) : 4;
              const isPeak = metrics.peakRevenue > 0 && hr === metrics.peakHour;
              return (
                <div key={hr} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex-1 flex items-end">
                    <div
                      title={`${String(hr).padStart(2, '0')}:00 · ${formatMoney(bucket.revenue, currency)} (${bucket.count} pedidos)`}
                      className={`w-full rounded-t-sm transition-all duration-200 ${
                        isPeak
                          ? 'bg-orange-600'
                          : bucket.revenue > 0
                          ? 'bg-zinc-800'
                          : 'bg-zinc-100'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {hr}h
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Combos Más Rentables
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Ordenados por utilidad neta generada
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('combos')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer whitespace-nowrap"
            >
              <span>Ver todos</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topCombos.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              Agrega combos para visualizar su margen y rentabilidad.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {topCombos.map((combo) => (
                <div
                  key={combo.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FoodImage
                      imageKey={combo.imageKey}
                      alt={combo.name}
                      className="w-12 h-10 rounded-lg shrink-0 border border-zinc-200"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">
                        {combo.name}
                      </p>
                      <p className="text-xs text-zinc-500 tabular-nums">
                        {combo.units} vendidos · Margen {combo.unitMarginPct}%
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                      +{formatMoney(combo.profit, currency)}
                    </p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {formatMoney(combo.price, currency)} c/u
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Cierre Automático de Jornada
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Desglose exacto sin cuentas manuales ({todayKey})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={exportDailyCsv}
                disabled={todayOrders.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-200 rounded-lg text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Hoy</span>
              </button>
              <button
                type="button"
                onClick={exportFullBackupJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-200 rounded-lg text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Respaldo JSON</span>
              </button>
              <a
                href="/brasacrm-github.zip"
                download="brasacrm-github.zip"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white rounded-lg text-xs font-semibold hover:bg-zinc-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Carpeta ZIP</span>
              </a>
            </div>
          </div>

          <div className="divide-y divide-zinc-100 text-sm">
            {(['Efectivo', 'Tarjeta', 'Transferencia', 'Pago Móvil'] as const).map((method) => (
              <div key={method} className="py-2.5 flex items-center justify-between">
                <span className="text-zinc-600">{method}</span>
                <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                  {formatMoney(metrics.paymentBreakdown[method], currency)}
                </span>
              </div>
            ))}
            <div className="pt-3 flex items-center justify-between font-semibold">
              <span className="text-zinc-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Total Neto en Caja + Bancos
              </span>
              <span className="font-mono text-base text-zinc-900 tabular-nums">
                {formatMoney(metrics.revenue, currency)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Cobertura de Inventario en Hora Pico
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Insumos priorizados por horas de demanda alta restantes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventario')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer whitespace-nowrap"
            >
              <span>Ajustar stock</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              Registra tus insumos clave para monitorear cuántas horas pico cubren.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {lowStockItems.map((item) => {
                const isCritical = item.currentStock <= item.minStock || item.peakHoursLeft < 1.5;
                return (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-900 truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500 tabular-nums">
                        Stock: {item.currentStock} {item.unit} · Consumo pico:{' '}
                        {item.peakDemandPerHour}/hr
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {isCritical ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Cubre {item.peakHoursLeft.toFixed(1)}h pico
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-emerald-700 tabular-nums">
                          Cubre {item.peakHoursLeft.toFixed(1)}h pico
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={onNewOrder}
              className="w-full py-2.5 px-4 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              + Registrar Venta Rápida
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

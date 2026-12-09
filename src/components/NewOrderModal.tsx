import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Tag,
  UserCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  CreditCard,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  ComboCategory,
  ComboItem,
  CurrencyCode,
  Customer,
  FAST_FOOD_MENU_TEMPLATES,
  FoodTemplate,
  OrderChannel,
  OrderLineItem,
  PaymentMethod,
  PaymentSplit,
  Promotion,
  SINGLE_PAYMENT_METHODS,
  SinglePaymentMethod,
  formatMoney,
  getTodayDateKey,
  sanitizeText,
} from '../types/crm';
import { FoodImage } from './FoodImage';

export interface NewOrderPayload {
  orderNumber: string;
  customerId: string;
  customerName: string;
  itemsSummary: string;
  items: OrderLineItem[];
  itemCount: number;
  totalAmount: number;
  totalCost: number;
  discountAmount: number;
  promoCode: string;
  paymentMethod: PaymentMethod;
  paymentSplits: PaymentSplit[];
  channel: OrderChannel;
  hourSlot: number;
  dateKey: string;
  matchedCustomer?: Customer;
  matchedPromo?: Promotion;
}

interface NewOrderModalProps {
  open: boolean;
  onClose: () => void;
  combos: ComboItem[];
  customers: Customer[];
  promotions: Promotion[];
  currency: CurrencyCode;
  nextOrderSeq: number;
  onCreateOrder: (payload: NewOrderPayload) => Promise<void>;
  onAddTemplatesBatch: (templates: FoodTemplate[]) => Promise<void>;
}

const MODAL_CATEGORIES: ('Todos' | ComboCategory)[] = [
  'Todos',
  'Hamburguesas',
  'Hot Dogs',
  'Pollo',
  'Acompañamientos',
  'Bebidas',
];

export function NewOrderModal({
  open,
  onClose,
  combos,
  customers,
  promotions,
  currency,
  nextOrderSeq,
  onCreateOrder,
  onAddTemplatesBatch,
}: NewOrderModalProps) {
  const activeCombos = useMemo(() => combos.filter((c) => c.active), [combos]);
  const activePromos = useMemo(() => promotions.filter((p) => p.active), [promotions]);

  const [categoryFilter, setCategoryFilter] = useState<'Todos' | ComboCategory>('Todos');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerId, setCustomerId] = useState<string>('walk-in');
  const [walkInName, setWalkInName] = useState<string>('Cliente de mostrador');
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'single' | 'split'>('single');
  const [singlePaymentMethod, setSinglePaymentMethod] =
    useState<SinglePaymentMethod>('Efectivo');
  const [splits, setSplits] = useState<{ method: SinglePaymentMethod; amount: string }[]>([
    { method: 'Efectivo', amount: '' },
    { method: 'Tarjeta', amount: '' },
  ]);
  const [channel, setChannel] = useState<OrderChannel>('Mostrador');
  const [hourSlot, setHourSlot] = useState<number>(() => new Date().getHours());
  const [submitting, setSubmitting] = useState(false);
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setHourSlot(new Date().getHours());
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const visibleCombos = useMemo(
    () =>
      activeCombos.filter(
        (c) => categoryFilter === 'Todos' || c.category === categoryFilter,
      ),
    [activeCombos, categoryFilter],
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId),
    [customers, customerId],
  );

  const matchedPromo = useMemo(() => {
    const clean = promoCodeInput.trim().toUpperCase();
    if (!clean) return undefined;
    return activePromos.find((p) => p.code.toUpperCase() === clean);
  }, [activePromos, promoCodeInput]);

  const cartLines = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([comboId, qty]) => {
        const combo = activeCombos.find((c) => c.id === comboId);
        if (!combo) return null;
        return {
          comboId: combo.id,
          comboName: sanitizeText(combo.name, BLUEPRINT_LIMITS.NAME_MAX),
          qty,
          unitPrice: combo.price,
          unitCost: combo.cost,
        };
      })
      .filter((x): x is OrderLineItem => x !== null)
      .slice(0, BLUEPRINT_LIMITS.ORDER_ITEMS_MAX);
  }, [cart, activeCombos]);

  const subtotal = useMemo(
    () => cartLines.reduce((acc, item) => acc + item.unitPrice * item.qty, 0),
    [cartLines],
  );
  const totalCost = useMemo(
    () => cartLines.reduce((acc, item) => acc + item.unitCost * item.qty, 0),
    [cartLines],
  );
  const itemCount = useMemo(
    () => cartLines.reduce((acc, item) => acc + item.qty, 0),
    [cartLines],
  );
  const discountAmount = useMemo(() => {
    if (!matchedPromo) return 0;
    return Math.round(subtotal * (matchedPromo.discountPercent / 100) * 100) / 100;
  }, [matchedPromo, subtotal]);
  const totalAmount = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const parsedSplits = useMemo<PaymentSplit[]>(() => {
    return splits
      .map((s) => ({
        method: s.method,
        amount: Math.max(0, Math.round((Number(s.amount) || 0) * 100) / 100),
      }))
      .filter((s) => s.amount > 0);
  }, [splits]);

  const splitsSum = useMemo(
    () => Math.round(parsedSplits.reduce((sum, s) => sum + s.amount, 0) * 100) / 100,
    [parsedSplits],
  );

  const splitDiff = Math.round((totalAmount - splitsSum) * 100) / 100;
  const isSplitValid =
    paymentMode === 'single' || (parsedSplits.length >= 1 && Math.abs(splitDiff) < 0.01);

  if (!open) return null;

  const adjustQty = (comboId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[comboId] || 0;
      const next = Math.max(0, Math.min(50, current + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[comboId];
        return copy;
      }
      if (current === 0 && Object.keys(prev).length >= BLUEPRINT_LIMITS.ORDER_ITEMS_MAX) {
        setErrorMsg(`Máximo ${BLUEPRINT_LIMITS.ORDER_ITEMS_MAX} productos distintos por pedido.`);
        return prev;
      }
      setErrorMsg(null);
      return { ...prev, [comboId]: next };
    });
  };

  const handleLoadQuickMenu = async () => {
    setLoadingMenu(true);
    try {
      await onAddTemplatesBatch(FAST_FOOD_MENU_TEMPLATES);
    } finally {
      setLoadingMenu(false);
    }
  };

  const switchToSplitMode = () => {
    setPaymentMode('split');
    if (totalAmount > 0 && splits.every((s) => !s.amount)) {
      const half = Math.round((totalAmount / 2) * 100) / 100;
      const rest = Math.round((totalAmount - half) * 100) / 100;
      setSplits([
        { method: singlePaymentMethod, amount: String(half) },
        {
          method: singlePaymentMethod === 'Efectivo' ? 'Tarjeta' : 'Efectivo',
          amount: String(rest),
        },
      ]);
    }
  };

  const addSplitRow = () => {
    if (splits.length >= BLUEPRINT_LIMITS.PAYMENT_SPLITS_MAX) return;
    const used = new Set(splits.map((s) => s.method));
    const nextMethod =
      SINGLE_PAYMENT_METHODS.find((m) => !used.has(m)) || 'Transferencia';
    setSplits((prev) => [...prev, { method: nextMethod, amount: '' }]);
  };

  const removeSplitRow = (index: number) => {
    if (splits.length <= 2) return;
    setSplits((prev) => prev.filter((_, idx) => idx !== index));
  };

  const fillRemainingForRow = (index: number) => {
    const otherSum = splits.reduce((acc, s, idx) => {
      if (idx === index) return acc;
      return acc + (Math.max(0, Number(s.amount) || 0));
    }, 0);
    const remaining = Math.max(0, Math.round((totalAmount - otherSum) * 100) / 100);
    setSplits((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, amount: String(remaining) } : row,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartLines.length === 0) {
      setErrorMsg('Agrega al menos una hamburguesa, combo o bebida al pedido.');
      return;
    }

    if (paymentMode === 'split' && Math.abs(splitDiff) >= 0.01) {
      setErrorMsg(
        `Los montos de los métodos de pago deben sumar exactamente ${formatMoney(totalAmount, currency)}.`,
      );
      return;
    }

    const finalSplits: PaymentSplit[] =
      paymentMode === 'single'
        ? [{ method: singlePaymentMethod, amount: totalAmount }]
        : parsedSplits;

    const finalMethod: PaymentMethod =
      finalSplits.length > 1 ? 'Mixto' : finalSplits[0].method;

    const finalCustomerName = selectedCustomer
      ? sanitizeText(selectedCustomer.name, BLUEPRINT_LIMITS.NAME_MAX)
      : sanitizeText(walkInName || 'Cliente de mostrador', BLUEPRINT_LIMITS.NAME_MAX);

    const summary = sanitizeText(
      cartLines.map((l) => `${l.qty}x ${l.comboName}`).join(', '),
      BLUEPRINT_LIMITS.SUMMARY_MAX,
    );

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onCreateOrder({
        orderNumber: `PED-${nextOrderSeq}`,
        customerId: selectedCustomer ? selectedCustomer.id : 'walk-in',
        customerName: finalCustomerName,
        itemsSummary: summary,
        items: cartLines,
        itemCount,
        totalAmount,
        totalCost,
        discountAmount,
        promoCode: matchedPromo ? matchedPromo.code : '',
        paymentMethod: finalMethod,
        paymentSplits: finalSplits,
        channel,
        hourSlot,
        dateKey: getTodayDateKey(),
        matchedCustomer: selectedCustomer,
        matchedPromo,
      });
      setCart({});
      setPromoCodeInput('');
      setCustomerId('walk-in');
      setPaymentMode('single');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-order-title"
        className="bg-white border border-zinc-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="new-order-title" className="font-display text-lg font-semibold text-zinc-900">
              Registrar Nuevo Pedido · PED-{nextOrderSeq}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Selecciona hamburguesas, hot dogs, pollo, papas o bebidas y cobra con uno o varios métodos de pago
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-zinc-400 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-semibold text-zinc-900">
                1. Menú de comida rápida ({activeCombos.length} activos)
              </label>
              <span className="text-xs text-zinc-500 tabular-nums">
                {itemCount} piezas en pedido
              </span>
            </div>

            {activeCombos.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg w-fit">
                {MODAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {activeCombos.length === 0 ? (
              <div className="p-6 border border-dashed border-zinc-300 rounded-xl text-center space-y-3">
                <p className="text-sm text-zinc-600">
                  Aún no tienes hamburguesas, hot dogs ni bebidas en tu menú activo.
                </p>
                <button
                  type="button"
                  onClick={handleLoadQuickMenu}
                  disabled={loadingMenu}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {loadingMenu
                    ? 'Cargando menú...'
                    : 'Cargar Menú de Comida Rápida (10 productos)'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleCombos.map((combo) => {
                  const qty = cart[combo.id] || 0;
                  const unitProfit = combo.price - combo.cost;
                  return (
                    <div
                      key={combo.id}
                      className={`p-3 border rounded-lg flex items-center justify-between gap-3 transition-colors ${
                        qty > 0 ? 'border-orange-400 bg-orange-50/40' : 'border-zinc-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FoodImage
                          imageKey={combo.imageKey}
                          alt={combo.name}
                          className="w-12 h-10 rounded-md shrink-0 border border-zinc-200"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">
                            {combo.name}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                            {formatMoney(combo.price, currency)} · Utilidad{' '}
                            {formatMoney(unitProfit, currency)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQty(combo.id, -1)}
                          aria-label={`Quitar ${combo.name}`}
                          className="w-8 h-8 flex items-center justify-center border border-zinc-200 rounded-md text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-mono font-semibold text-zinc-900 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(combo.id, 1)}
                          aria-label={`Agregar ${combo.name}`}
                          className="w-8 h-8 flex items-center justify-center border border-zinc-200 rounded-md bg-white text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-200">
            <div>
              <label className="block text-sm font-semibold text-zinc-900 mb-1.5">
                2. Cliente
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="walk-in">Cliente general (Mostrador)</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.loyaltyTier} ({c.visitsCount} visitas)
                  </option>
                ))}
              </select>

              {customerId === 'walk-in' ? (
                <input
                  type="text"
                  value={walkInName}
                  maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Nombre o referencia breve"
                  className="mt-2 w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              ) : (
                selectedCustomer && (
                  <div className="mt-2 p-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-700 space-y-1">
                    <div className="flex items-center gap-1.5 font-medium text-zinc-900">
                      <UserCheck className="w-3.5 h-3.5 text-orange-600" />
                      <span>Favorito: {selectedCustomer.favoriteCombo || 'Sin definir'}</span>
                    </div>
                    {selectedCustomer.preferences && (
                      <p className="text-zinc-600">
                        Preferencias: {selectedCustomer.preferences}
                      </p>
                    )}
                  </div>
                )
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-zinc-900 mb-1.5">
                  3. Promoción y Canal
                </label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoCodeInput}
                    maxLength={BLUEPRINT_LIMITS.CODE_MAX}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    placeholder={
                      activePromos.length > 0
                        ? `Código promo (ej. ${activePromos[0].code})`
                        : 'Código promo (opcional)'
                    }
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg bg-white text-zinc-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                {matchedPromo && (
                  <p className="text-xs text-emerald-700 mt-1 font-medium">
                    Aplicada: {matchedPromo.title} (-{matchedPromo.discountPercent}%)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Canal de entrega
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as OrderChannel)}
                    className="w-full px-2.5 py-2 text-xs border border-zinc-200 rounded-lg bg-white text-zinc-900"
                  >
                    <option value="Mostrador">Mostrador</option>
                    <option value="Para llevar">Para llevar</option>
                    <option value="Domicilio">Domicilio</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Franja horaria
                  </label>
                  <select
                    value={hourSlot}
                    onChange={(e) => setHourSlot(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs border border-zinc-200 rounded-lg bg-white text-zinc-900 tabular-nums"
                  >
                    {Array.from({ length: 15 }, (_, idx) => idx + 9).map((hr) => (
                      <option key={hr} value={hr}>
                        {String(hr).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-orange-600" />
                4. Métodos de pago
              </label>

              <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPaymentMode('single')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    paymentMode === 'single'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Un solo método
                </button>
                <button
                  type="button"
                  onClick={switchToSplitMode}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    paymentMode === 'split'
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  Varios métodos (Dividir)
                </button>
              </div>
            </div>

            {paymentMode === 'single' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SINGLE_PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSinglePaymentMethod(method)}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      singlePaymentMethod === method
                        ? 'border-orange-600 bg-orange-50 text-orange-700'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            ) : (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 space-y-3">
                <div className="space-y-2.5">
                  {splits.map((row, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <select
                        value={row.method}
                        onChange={(e) =>
                          setSplits((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, method: e.target.value as SinglePaymentMethod }
                                : item,
                            ),
                          )
                        }
                        className="px-3 py-2 text-xs font-medium border border-zinc-200 rounded-lg bg-white text-zinc-900 min-w-[140px]"
                      >
                        {SINGLE_PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>

                      <div className="relative flex-1 min-w-[140px]">
                        <span className="text-xs font-mono text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2">
                          {currency === 'DOP' ? 'RD$' : '$'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={row.amount}
                          onChange={(e) =>
                            setSplits((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, amount: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="0.00"
                          className="w-full pl-11 pr-3 py-2 text-xs font-mono border border-zinc-200 rounded-lg bg-white text-zinc-900 tabular-nums"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => fillRemainingForRow(idx)}
                        className="px-2.5 py-2 text-xs font-medium border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        Completar
                      </button>

                      {splits.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeSplitRow(idx)}
                          aria-label="Quitar método"
                          className="p-2 text-zinc-400 hover:text-red-600 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 text-xs">
                  {splits.length < BLUEPRINT_LIMITS.PAYMENT_SPLITS_MAX ? (
                    <button
                      type="button"
                      onClick={addSplitRow}
                      className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar otro método
                    </button>
                  ) : (
                    <span className="text-zinc-500">Máximo 4 métodos por pedido</span>
                  )}

                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      Math.abs(splitDiff) < 0.01 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {Math.abs(splitDiff) < 0.01
                      ? `Cuadrado: ${formatMoney(splitsSum, currency)}`
                      : splitDiff > 0
                      ? `Faltan ${formatMoney(splitDiff, currency)}`
                      : `Excede por ${formatMoney(Math.abs(splitDiff), currency)}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-lg flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5 text-sm">
              <div className="text-zinc-600 tabular-nums">
                Subtotal: {formatMoney(subtotal, currency)}
                {discountAmount > 0 && (
                  <span className="text-emerald-700 ml-2">
                    Descuento: -{formatMoney(discountAmount, currency)}
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-500 tabular-nums">
                Utilidad neta estimada:{' '}
                <strong className="text-zinc-900">
                  {formatMoney(totalAmount - totalCost, currency)}
                </strong>
              </div>
            </div>
            <div className="text-right">
              <span className="block text-xs text-zinc-500">Total a cobrar</span>
              <span className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                {formatMoney(totalAmount, currency)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || cartLines.length === 0 || !isSplitValid}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              {submitting ? 'Guardando...' : 'Cobrar y Registrar Pedido'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

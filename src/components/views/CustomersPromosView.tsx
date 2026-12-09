import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Tag, Star, X, Check } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  ComboItem,
  CurrencyCode,
  Customer,
  LoyaltyTier,
  Promotion,
  PromoTargetTier,
  formatMoney,
  sanitizeText,
} from '../../types/crm';

interface CustomersPromosViewProps {
  customers: Customer[];
  promotions: Promotion[];
  combos: ComboItem[];
  currency: CurrencyCode;
  onSaveCustomer: (
    data: {
      name: string;
      phone: string;
      favoriteCombo: string;
      preferences: string;
      loyaltyTier: LoyaltyTier;
    },
    editId?: string,
  ) => Promise<void>;
  onDeleteCustomer: (customerId: string) => Promise<void>;
  onSavePromo: (
    data: {
      title: string;
      code: string;
      discountPercent: number;
      targetTier: PromoTargetTier;
      active: boolean;
    },
    editId?: string,
  ) => Promise<void>;
  onTogglePromo: (promoId: string, active: boolean) => Promise<void>;
  onDeletePromo: (promoId: string) => Promise<void>;
}

export function CustomersPromosView({
  customers,
  promotions,
  combos,
  currency,
  onSaveCustomer,
  onDeleteCustomer,
  onSavePromo,
  onTogglePromo,
  onDeletePromo,
}: CustomersPromosViewProps) {
  const [section, setSection] = useState<'clientes' | 'promos'>('clientes');
  const [tierFilter, setTierFilter] = useState<'Todos' | LoyaltyTier>('Todos');
  const [search, setSearch] = useState('');

  // Customer form
  const [showCustForm, setShowCustForm] = useState(false);
  const [editCustId, setEditCustId] = useState<string | null>(null);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custFavCombo, setCustFavCombo] = useState('');
  const [custPrefs, setCustPrefs] = useState('');
  const [custTier, setCustTier] = useState<LoyaltyTier>('Nuevo');
  const [savingCust, setSavingCust] = useState(false);

  // Promo form
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [editPromoId, setEditPromoId] = useState<string | null>(null);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState('15');
  const [promoTarget, setPromoTarget] = useState<PromoTargetTier>('Frecuente');
  const [promoActive, setPromoActive] = useState(true);
  const [savingPromo, setSavingPromo] = useState(false);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (tierFilter !== 'Todos' && c.loyaltyTier !== tierFilter) return false;
        if (q) {
          return (
            c.name.toLowerCase().includes(q) ||
            c.preferences.toLowerCase().includes(q) ||
            c.favoriteCombo.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [customers, tierFilter, search]);

  const openNewCustomer = () => {
    setEditCustId(null);
    setCustName('');
    setCustPhone('');
    setCustFavCombo(combos[0]?.name || '');
    setCustPrefs('');
    setCustTier('Nuevo');
    setShowCustForm(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditCustId(c.id);
    setCustName(c.name);
    setCustPhone(c.phone);
    setCustFavCombo(c.favoriteCombo);
    setCustPrefs(c.preferences);
    setCustTier(c.loyaltyTier);
    setShowCustForm(true);
  };

  const handleCustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(custName, BLUEPRINT_LIMITS.NAME_MAX);
    if (!cleanName) return;
    setSavingCust(true);
    try {
      await onSaveCustomer(
        {
          name: cleanName,
          phone: sanitizeText(custPhone, BLUEPRINT_LIMITS.PHONE_MAX),
          favoriteCombo: sanitizeText(custFavCombo, BLUEPRINT_LIMITS.NAME_MAX),
          preferences: sanitizeText(custPrefs, BLUEPRINT_LIMITS.PREFERENCES_MAX),
          loyaltyTier: custTier,
        },
        editCustId || undefined,
      );
      setShowCustForm(false);
    } finally {
      setSavingCust(false);
    }
  };

  const openNewPromo = () => {
    setEditPromoId(null);
    setPromoTitle('');
    setPromoCode('');
    setPromoDiscount('15');
    setPromoTarget('Frecuente');
    setPromoActive(true);
    setShowPromoForm(true);
  };

  const openEditPromo = (p: Promotion) => {
    setEditPromoId(p.id);
    setPromoTitle(p.title);
    setPromoCode(p.code);
    setPromoDiscount(String(p.discountPercent));
    setPromoTarget(p.targetTier);
    setPromoActive(p.active);
    setShowPromoForm(true);
  };

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(promoTitle, BLUEPRINT_LIMITS.NAME_MAX);
    const cleanCode = promoCode
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, BLUEPRINT_LIMITS.CODE_MAX);
    const disc = Math.min(90, Math.max(1, Number(promoDiscount) || 10));
    if (!cleanTitle || cleanCode.length < 2) return;

    setSavingPromo(true);
    try {
      await onSavePromo(
        {
          title: cleanTitle,
          code: cleanCode,
          discountPercent: disc,
          targetTier: promoTarget,
          active: promoActive,
        },
        editPromoId || undefined,
      );
      setShowPromoForm(false);
    } finally {
      setSavingPromo(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSection('clientes')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              section === 'clientes'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Clientes Frecuentes ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('promos')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              section === 'promos'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Promociones y Códigos ({promotions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={section === 'clientes' ? openNewCustomer : openNewPromo}
          className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{section === 'clientes' ? 'Registrar Cliente' : 'Nueva Promoción'}</span>
        </button>
      </div>

      {section === 'clientes' ? (
        <div className="space-y-4">
          {showCustForm && (
            <form
              onSubmit={handleCustSubmit}
              className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-zinc-900">
                  {editCustId ? 'Editar Cliente' : 'Nuevo Cliente Frecuente'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCustForm(false)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Ej. Sofía Mendoza"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="55 1234 5678"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Combo favorito
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    value={custFavCombo}
                    onChange={(e) => setCustFavCombo(e.target.value)}
                    placeholder="Combo Doble Smash"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Nivel de fidelidad
                  </label>
                  <select
                    value={custTier}
                    onChange={(e) => setCustTier(e.target.value as LoyaltyTier)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Nuevo">Nuevo</option>
                    <option value="Frecuente">Frecuente</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Preferencias y notas del pedido
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.PREFERENCES_MAX}
                  value={custPrefs}
                  onChange={(e) => setCustPrefs(e.target.value)}
                  placeholder="Ej. Sin cebolla, aderezo chipotle aparte, papas extra crujientes"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCustForm(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCust}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingCust ? 'Guardando...' : 'Guardar Cliente'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
              {(['Todos', 'VIP', 'Frecuente', 'Nuevo'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                    tierFilter === tier
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre o gusto..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            {filteredCustomers.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-500">
                No hay clientes que coincidan con la búsqueda.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                      <th className="py-3 px-4">Cliente</th>
                      <th className="py-3 px-4">Preferencias y Combo Favorito</th>
                      <th className="py-3 px-4">Nivel</th>
                      <th className="py-3 px-4 text-right">Visitas</th>
                      <th className="py-3 px-4 text-right">Consumo Total</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-zinc-50/70">
                        <td className="py-3 px-4 align-top">
                          <p className="font-semibold text-zinc-900">{c.name}</p>
                          <p className="text-xs text-zinc-500 font-mono">
                            {c.phone || 'Sin teléfono'}
                          </p>
                        </td>
                        <td className="py-3 px-4 align-top max-w-md">
                          <p className="text-zinc-900 font-medium">
                            {c.favoriteCombo || 'Sin combo asignado'}
                          </p>
                          <p className="text-xs text-zinc-600 mt-0.5">
                            {c.preferences || 'Sin preferencias registradas'}
                          </p>
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              c.loyaltyTier === 'VIP'
                                ? 'text-orange-700'
                                : c.loyaltyTier === 'Frecuente'
                                ? 'text-emerald-700'
                                : 'text-zinc-600'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5" />
                            {c.loyaltyTier}
                          </span>
                        </td>
                        <td className="py-3 px-4 align-top text-right font-mono tabular-nums text-zinc-800">
                          {c.visitsCount}
                        </td>
                        <td className="py-3 px-4 align-top text-right font-mono font-semibold tabular-nums text-zinc-900">
                          {formatMoney(c.totalSpent, currency)}
                        </td>
                        <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditCustomer(c)}
                            aria-label={`Editar ${c.name}`}
                            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomer(c.id)}
                            aria-label={`Eliminar ${c.name}`}
                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {showPromoForm && (
            <form
              onSubmit={handlePromoSubmit}
              className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-zinc-900">
                  {editPromoId ? 'Editar Promoción' : 'Crear Promoción de Fidelización'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPromoForm(false)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Nombre de la campaña
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder="Ej. 20% VIP Noche de Hamburguesas"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Código (A-Z, 0-9)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.CODE_MAX}
                    value={promoCode}
                    onChange={(e) =>
                      setPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="VIP20"
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Descuento (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={promoDiscount}
                    onChange={(e) => setPromoDiscount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <select
                    value={promoTarget}
                    onChange={(e) => setPromoTarget(e.target.value as PromoTargetTier)}
                    className="px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Todos">Para todos los clientes</option>
                    <option value="Frecuente">Clientes Frecuentes</option>
                    <option value="VIP">Solo clientes VIP</option>
                  </select>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={promoActive}
                      onChange={(e) => setPromoActive(e.target.checked)}
                    />
                    Activa inmediatamente
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPromoForm(false)}
                    className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingPromo}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {savingPromo ? 'Guardando...' : 'Guardar Promoción'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {promotions.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
              Crea promociones con código para premiar a tus clientes frecuentes y aumentar el ticket promedio.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {promotions.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Público: {p.targetTier}</span>
                      <span className={p.active ? 'text-emerald-700 font-semibold' : 'text-zinc-400'}>
                        {p.active ? 'Activa' : 'Inactiva'}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-zinc-900">
                      {p.title}
                    </h3>
                    <div className="flex items-center gap-2 pt-1">
                      <Tag className="w-3.5 h-3.5 text-orange-600" />
                      <span className="font-mono text-sm font-bold text-zinc-900">
                        {p.code}
                      </span>
                      <span className="text-xs text-zinc-500 tabular-nums">
                        · {p.discountPercent}% de descuento
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
                    <span className="text-zinc-600 tabular-nums">
                      {p.redemptions} canjes aplicados
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onTogglePromo(p.id, !p.active)}
                        className="px-2 py-1 font-medium text-zinc-700 hover:bg-zinc-100 rounded cursor-pointer"
                      >
                        {p.active ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditPromo(p)}
                        aria-label={`Editar ${p.title}`}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePromo(p.id)}
                        aria-label={`Eliminar ${p.title}`}
                        className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

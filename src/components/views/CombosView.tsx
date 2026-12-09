import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Sparkles, UtensilsCrossed } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  ComboCategory,
  ComboImageKey,
  ComboItem,
  CurrencyCode,
  FAST_FOOD_MENU_TEMPLATES,
  FoodTemplate,
  OrderRecord,
  formatMoney,
  sanitizeText,
} from '../../types/crm';
import { FoodImage } from '../FoodImage';

interface CombosViewProps {
  combos: ComboItem[];
  orders: OrderRecord[];
  currency: CurrencyCode;
  onSaveCombo: (
    data: {
      name: string;
      category: ComboCategory;
      price: number;
      cost: number;
      imageKey: ComboImageKey;
      active: boolean;
    },
    editId?: string,
  ) => Promise<void>;
  onAddTemplatesBatch: (templates: FoodTemplate[]) => Promise<void>;
  onToggleActive: (comboId: string, active: boolean) => Promise<void>;
  onDeleteCombo: (comboId: string) => Promise<void>;
}

const CATEGORIES: ComboCategory[] = [
  'Hamburguesas',
  'Hot Dogs',
  'Pollo',
  'Acompañamientos',
  'Bebidas',
];

export function CombosView({
  combos,
  orders,
  currency,
  onSaveCombo,
  onAddTemplatesBatch,
  onToggleActive,
  onDeleteCombo,
}: CombosViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ComboCategory>('Hamburguesas');
  const [price, setPrice] = useState('150');
  const [cost, setCost] = useState('55');
  const [imageKey, setImageKey] = useState<ComboImageKey>('burger');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingTemplateId, setAddingTemplateId] = useState<string | null>(null);
  const [addingAll, setAddingAll] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'Todos' | ComboCategory>('Todos');

  const existingNames = useMemo(
    () => new Set(combos.map((c) => c.name.trim().toLowerCase())),
    [combos],
  );

  const missingTemplates = useMemo(
    () =>
      FAST_FOOD_MENU_TEMPLATES.filter(
        (t) => !existingNames.has(t.name.trim().toLowerCase()),
      ),
    [existingNames],
  );

  const comboStats = useMemo(() => {
    const map: Record<string, { units: number; revenue: number; profit: number }> = {};
    for (const o of orders.filter((ord) => ord.status !== 'Cancelado')) {
      for (const line of o.items) {
        if (!map[line.comboId]) map[line.comboId] = { units: 0, revenue: 0, profit: 0 };
        map[line.comboId].units += line.qty;
        map[line.comboId].revenue += line.unitPrice * line.qty;
        map[line.comboId].profit += (line.unitPrice - line.unitCost) * line.qty;
      }
    }
    return map;
  }, [orders]);

  const enrichedCombos = useMemo(() => {
    return combos
      .filter((c) => categoryFilter === 'Todos' || c.category === categoryFilter)
      .map((c) => {
        const s = comboStats[c.id] || { units: 0, revenue: 0, profit: 0 };
        const unitProfit = c.price - c.cost;
        const marginPct = c.price > 0 ? Math.round((unitProfit / c.price) * 100) : 0;
        return { ...c, ...s, unitProfit, marginPct };
      })
      .sort((a, b) => b.profit - a.profit || b.marginPct - a.marginPct);
  }, [combos, comboStats, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setCategory('Hamburguesas');
    setPrice('150');
    setCost('55');
    setImageKey('burger');
    setActive(true);
    setShowForm(true);
  };

  const openEdit = (combo: ComboItem) => {
    setEditingId(combo.id);
    setName(combo.name);
    setCategory(combo.category);
    setPrice(String(combo.price));
    setCost(String(combo.cost));
    setImageKey(combo.imageKey);
    setActive(combo.active);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, BLUEPRINT_LIMITS.NAME_MAX);
    const numPrice = Math.max(1, Number(price) || 0);
    const numCost = Math.max(0, Number(cost) || 0);
    if (!cleanName) return;

    setSaving(true);
    try {
      await onSaveCombo(
        {
          name: cleanName,
          category,
          price: numPrice,
          cost: numCost,
          imageKey,
          active,
        },
        editingId || undefined,
      );
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSingleTemplate = async (tpl: FoodTemplate) => {
    setAddingTemplateId(tpl.id);
    try {
      await onSaveCombo({
        name: tpl.name,
        category: tpl.category,
        price: tpl.price,
        cost: tpl.cost,
        imageKey: tpl.imageKey,
        active: true,
      });
    } finally {
      setAddingTemplateId(null);
    }
  };

  const handleAddAllMissing = async () => {
    if (missingTemplates.length === 0) return;
    setAddingAll(true);
    try {
      await onAddTemplatesBatch(missingTemplates);
      setShowTemplates(false);
    } finally {
      setAddingAll(false);
    }
  };

  const shouldShowTemplates = showTemplates || combos.length === 0;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          {(['Todos', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {missingTemplates.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 border border-zinc-200 bg-white text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UtensilsCrossed className="w-4 h-4 text-orange-600" />
              <span>
                {shouldShowTemplates ? 'Ocultar Catálogo Rápido' : `Catálogo Rápido (${missingTemplates.length})`}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-zinc-900">
              {editingId ? 'Editar Producto o Combo' : 'Agregar Producto al Menú'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Nombre del producto o combo
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Hamburguesa Doble Tocino"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComboCategory)}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Precio venta
              </label>
              <input
                type="number"
                min={1}
                step="0.5"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Costo insumos
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-100">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="text-xs font-medium text-zinc-700 mr-2">
                  Fotografía:
                </label>
                <select
                  value={imageKey}
                  onChange={(e) => setImageKey(e.target.value as ComboImageKey)}
                  className="px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white"
                >
                  <option value="burger">Hamburguesa</option>
                  <option value="hotdog">Hot Dog</option>
                  <option value="pollo">Pollo Crujiente</option>
                  <option value="papas">Papas y Aros</option>
                  <option value="bebida">Bebida / Malteada</option>
                  <option value="custom">Puesto / General</option>
                </select>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="rounded border-zinc-300"
                />
                Disponible en caja
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {saving ? 'Guardando...' : editingId ? 'Actualizar' : 'Guardar Producto'}
              </button>
            </div>
          </div>
        </form>
      )}

      {shouldShowTemplates && missingTemplates.length > 0 && (
        <section className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900">
                Catálogo Base de Comida Rápida
              </h2>
              <p className="text-xs text-zinc-600 mt-0.5">
                Agrega hamburguesas, hot dogs, pollo crujiente, papas fritas y bebidas a tu menú en un clic con precios y costos sugeridos.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddAllMissing}
              disabled={addingAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {addingAll
                ? 'Agregando menú...'
                : `Agregar Todos (${missingTemplates.length} productos)`}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {missingTemplates.map((tpl) => {
              const marginPct = Math.round(((tpl.price - tpl.cost) / tpl.price) * 100);
              return (
                <div
                  key={tpl.id}
                  className="border border-zinc-200 rounded-xl overflow-hidden flex flex-col bg-zinc-50/40"
                >
                  <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                    <FoodImage
                      imageKey={tpl.imageKey}
                      alt={tpl.name}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-[11px] font-medium text-zinc-500">
                        {tpl.category} · Margen {marginPct}%
                      </span>
                      <h3 className="text-sm font-semibold text-zinc-900 mt-0.5 leading-snug">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-zinc-600 mt-1 line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/70">
                      <span className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                        {formatMoney(tpl.price, currency)}
                      </span>
                      <button
                        type="button"
                        disabled={addingTemplateId === tpl.id}
                        onClick={() => handleAddSingleTemplate(tpl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-zinc-900 text-white text-xs font-semibold rounded-md hover:bg-zinc-800 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Plus className="w-3 h-3" />
                        {addingTemplateId === tpl.id ? 'Agregando' : 'Agregar'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {enrichedCombos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {enrichedCombos.map((combo) => (
            <article
              key={combo.id}
              className="bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-zinc-100 relative overflow-hidden">
                <FoodImage
                  imageKey={combo.imageKey}
                  alt={combo.name}
                  className="w-full h-full"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <span>{combo.category}</span>
                    <span className={combo.active ? 'text-emerald-700 font-medium' : 'text-zinc-400'}>
                      {combo.active ? 'Activo en caja' : 'Pausado'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-zinc-900 mt-1">
                    {combo.name}
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-2 py-3 border-y border-zinc-100 text-xs">
                  <div>
                    <span className="text-zinc-500 block">Precio</span>
                    <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                      {formatMoney(combo.price, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Costo</span>
                    <span className="font-mono font-medium text-zinc-700 tabular-nums">
                      {formatMoney(combo.cost, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Margen</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {combo.marginPct}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-600 tabular-nums">
                    {combo.units} vendidos · Ganancia{' '}
                    <strong className="font-mono text-zinc-900">
                      {formatMoney(combo.profit, currency)}
                    </strong>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleActive(combo.id, !combo.active)}
                      className="px-2 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                    >
                      {combo.active ? 'Pausar' : 'Activar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(combo)}
                      aria-label={`Editar ${combo.name}`}
                      className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCombo(combo.id)}
                      aria-label={`Eliminar ${combo.name}`}
                      className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Plus, AlertTriangle, CheckCircle2, Pencil, Trash2, X, Check } from 'lucide-react';
import { BLUEPRINT_LIMITS, InventoryItem, sanitizeText } from '../../types/crm';

interface InventoryViewProps {
  inventory: InventoryItem[];
  onSaveItem: (
    data: {
      name: string;
      unit: string;
      currentStock: number;
      minStock: number;
      peakDemandPerHour: number;
      supplier: string;
    },
    editId?: string,
  ) => Promise<void>;
  onAdjustStock: (itemId: string, nextStock: number) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}

export function InventoryView({
  inventory,
  onSaveItem,
  onAdjustStock,
  onDeleteItem,
}: InventoryViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('porciones');
  const [currentStock, setCurrentStock] = useState('40');
  const [minStock, setMinStock] = useState('20');
  const [peakDemandPerHour, setPeakDemandPerHour] = useState('15');
  const [supplier, setSupplier] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'alert'>('all');

  const itemsWithPeak = useMemo(() => {
    return inventory
      .map((item) => {
        const hoursCovered =
          item.peakDemandPerHour > 0
            ? item.currentStock / item.peakDemandPerHour
            : 99;
        const isCritical = item.currentStock <= item.minStock || hoursCovered < 1.5;
        return { ...item, hoursCovered, isCritical };
      })
      .filter((i) => (filterMode === 'alert' ? i.isCritical : true))
      .sort((a, b) => a.hoursCovered - b.hoursCovered);
  }, [inventory, filterMode]);

  const openCreate = () => {
    setEditId(null);
    setName('');
    setUnit('porciones');
    setCurrentStock('40');
    setMinStock('20');
    setPeakDemandPerHour('15');
    setSupplier('');
    setShowForm(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditId(item.id);
    setName(item.name);
    setUnit(item.unit);
    setCurrentStock(String(item.currentStock));
    setMinStock(String(item.minStock));
    setPeakDemandPerHour(String(item.peakDemandPerHour));
    setSupplier(item.supplier);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, BLUEPRINT_LIMITS.NAME_MAX);
    const cleanUnit = sanitizeText(unit || 'unidades', BLUEPRINT_LIMITS.UNIT_MAX);
    if (!cleanName) return;

    setSaving(true);
    try {
      await onSaveItem(
        {
          name: cleanName,
          unit: cleanUnit,
          currentStock: Math.max(0, Number(currentStock) || 0),
          minStock: Math.max(0, Number(minStock) || 0),
          peakDemandPerHour: Math.max(0, Number(peakDemandPerHour) || 0),
          supplier: sanitizeText(supplier, BLUEPRINT_LIMITS.NAME_MAX),
        },
        editId || undefined,
      );
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Todos los insumos ({inventory.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('alert')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              filterMode === 'alert'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Alerta Hora Pico
          </button>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar Insumo</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-zinc-900">
              {editId ? 'Editar Insumo' : 'Registrar Insumo de Inventario'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Insumo
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Carne Smash 120g"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Unidad
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.UNIT_MAX}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="porciones"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Stock actual
              </label>
              <input
                type="number"
                min={0}
                required
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Stock mínimo
              </label>
              <input
                type="number"
                min={0}
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Consumo/hr pico
              </label>
              <input
                type="number"
                min={0}
                required
                value={peakDemandPerHour}
                onChange={(e) => setPeakDemandPerHour(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="w-full sm:w-72">
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Proveedor (opcional)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.NAME_MAX}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Ej. Panadería Central"
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>

            <div className="flex items-center gap-2 self-end">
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
                {saving ? 'Guardando...' : 'Guardar Insumo'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        {itemsWithPeak.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            No hay insumos en esta vista.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Insumo y Proveedor</th>
                  <th className="py-3 px-4 text-right">Stock Actual</th>
                  <th className="py-3 px-4 text-right">Mínimo</th>
                  <th className="py-3 px-4 text-right">Consumo Pico/Hr</th>
                  <th className="py-3 px-4">Autonomía Hora Pico</th>
                  <th className="py-3 px-4 text-right">Ajuste Rápido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {itemsWithPeak.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-zinc-900">{item.name}</p>
                      <p className="text-xs text-zinc-500">
                        {item.supplier || 'Proveedor directo'}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-zinc-900">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                      {item.minStock}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                      {item.peakDemandPerHour}/hr
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.isCritical ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Reabastecer · {item.hoursCovered.toFixed(1)}h pico
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Óptimo · {item.hoursCovered.toFixed(1)}h pico
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustStock(item.id, Math.max(0, item.currentStock - 5))
                          }
                          className="px-2 py-1 text-xs font-mono border border-zinc-200 rounded hover:bg-zinc-100 cursor-pointer"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, item.currentStock + 10)}
                          className="px-2 py-1 text-xs font-mono border border-zinc-200 rounded bg-white hover:bg-zinc-100 cursor-pointer"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Editar ${item.name}`}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded cursor-pointer ml-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Eliminar ${item.name}`}
                          className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { BLUEPRINT_LIMITS, CurrencyCode, StandProfile, sanitizeText } from '../types/crm';

interface StandSettingsModalProps {
  open: boolean;
  stand: StandProfile | null;
  onClose: () => void;
  onSave: (data: { name: string; dailyGoal: number; currency: CurrencyCode }) => Promise<void>;
}

export function StandSettingsModal({
  open,
  stand,
  onClose,
  onSave,
}: StandSettingsModalProps) {
  const [name, setName] = useState(stand?.name || 'Puesto La Brasa');
  const [dailyGoal, setDailyGoal] = useState(String(stand?.dailyGoal ?? 18000));
  const [currency, setCurrency] = useState<CurrencyCode>(stand?.currency || 'DOP');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (stand) {
      setName(stand.name);
      setDailyGoal(String(stand.dailyGoal));
      setCurrency(stand.currency);
    }
  }, [stand]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, BLUEPRINT_LIMITS.NAME_MAX);
    const goalNum = Math.max(0, Number(dailyGoal) || 0);
    if (!cleanName) return;

    setSaving(true);
    try {
      await onSave({ name: cleanName, dailyGoal: goalNum, currency });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stand-settings-title"
        className="bg-white border border-zinc-200 rounded-xl w-full max-w-md overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 id="stand-settings-title" className="font-display text-lg font-semibold text-zinc-900">
            Configuración del Puesto
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-zinc-400 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-1.5">
              Nombre del puesto
            </label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                Meta de venta diaria
              </label>
              <input
                type="number"
                min={0}
                step="100"
                required
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                Moneda
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="DOP">DOP (RD$ · República Dominicana)</option>
                <option value="MXN">MXN ($ · México)</option>
                <option value="USD">USD ($ · Dólar)</option>
                <option value="COP">COP ($ · Colombia)</option>
                <option value="EUR">EUR (€ · Euro)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

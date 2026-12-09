import { useState } from 'react';
import { ArrowRight, Flame, TrendingUp, Users, PackageCheck } from 'lucide-react';

interface LoginScreenProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

export function LoginScreen({ onSignIn, error }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <header className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 py-5 flex items-center justify-between gap-8 border-b border-zinc-200 bg-white">
        <span className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
          BrasaCRM
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          <a href="#beneficios" className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0">
            Seguimiento diario
          </a>
          <a href="#beneficios" className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0">
            Combos rentables
          </a>
          <a href="#beneficios" className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0">
            Clientes y promos
          </a>
          <a href="#beneficios" className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0">
            Horas pico
          </a>
        </nav>
        <button
          type="button"
          onClick={handleLogin}
          disabled={loading}
          className="px-4 py-2 text-sm font-semibold text-white bg-orange-600 rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          {loading ? 'Conectando...' : 'Entrar al CRM'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <section className="lg:col-span-6 px-6 sm:px-12 py-12 lg:py-16 flex flex-col justify-center bg-white border-r border-zinc-200">
          <div className="max-w-xl space-y-6">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <span>CRM de Comida Rápida</span>
              <span aria-hidden="true">·</span>
              <span>Ventas, Rentabilidad e Inventario</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-zinc-900 leading-[1.12] [text-wrap:balance]">
              Convierte cada pedido de tu puesto en crecimiento real
            </h1>

            <p className="text-base sm:text-[17px] text-zinc-700 leading-relaxed">
              Transforma el ritmo de tu puesto de comida rápida con un CRM diseñado para convertir cada pedido en crecimiento. Centraliza en un solo lugar el seguimiento diario de tus ventas, identifica tus combos más rentables y conoce las preferencias de tus clientes frecuentes para fidelizarlos con promociones irresistibles. Olvídate de las cuentas manuales al cierre de la jornada: toma decisiones ágiles basadas en datos reales, optimiza tu inventario según las horas pico y haz que cada venta cuente para llevar tu negocio al siguiente nivel.
            </p>

            {error && (
              <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleLogin}
                disabled={loading}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flame className="w-4 h-4" />
                {loading ? 'Iniciando sesión...' : 'Iniciar sesión con Google'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-zinc-500">
                Sincronización segura en la nube · Sin cuentas manuales
              </span>
            </div>

            <div id="beneficios" className="pt-8 mt-4 border-t border-zinc-200 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-zinc-900 font-semibold text-sm">
                  <TrendingUp className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Combos más rentables</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Margen real por unidad y ganancia neta acumulada al instante.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-zinc-900 font-semibold text-sm">
                  <Users className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Clientes y promos</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Guarda preferencias exactas y activa códigos para clientes VIP.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-zinc-900 font-semibold text-sm">
                  <PackageCheck className="w-4 h-4 text-orange-600 shrink-0" />
                  <span>Stock para hora pico</span>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Calcula cuántas horas de demanda alta cubre tu inventario actual.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 relative min-h-[360px] lg:min-h-full bg-zinc-900 overflow-hidden">
          <img
            src="/src/assets/images/hero_fast_food_stand_1796777342216.jpg"
            alt="Mostrador de puesto de comida rápida preparando hamburguesas y papas frescas"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-10 text-white space-y-2">
            <p className="text-xs font-medium text-zinc-300">
              Control operativo en tiempo real
            </p>
            <p className="font-display text-xl sm:text-2xl font-semibold max-w-lg [text-wrap:balance]">
              Cierre de caja automático, margen por combo y preparación exacta antes de cada hora pico.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

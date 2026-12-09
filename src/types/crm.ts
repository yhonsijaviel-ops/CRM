import { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'DOP' | 'MXN' | 'USD' | 'COP' | 'EUR';
export type ComboCategory = 'Hamburguesas' | 'Hot Dogs' | 'Pollo' | 'Bebidas' | 'Acompañamientos';
export type ComboImageKey = 'burger' | 'hotdog' | 'pollo' | 'papas' | 'bebida' | 'custom';
export type LoyaltyTier = 'Nuevo' | 'Frecuente' | 'VIP';
export type SinglePaymentMethod = 'Efectivo' | 'Tarjeta' | 'Transferencia' | 'Pago Móvil';
export type PaymentMethod = SinglePaymentMethod | 'Mixto';
export type OrderChannel = 'Mostrador' | 'Para llevar' | 'Domicilio';
export type OrderStatus = 'Pendiente' | 'Preparando' | 'Entregado' | 'Cancelado';
export type PromoTargetTier = 'Todos' | 'Frecuente' | 'VIP';

export type CrmView = 'resumen' | 'pedidos' | 'combos' | 'clientes' | 'inventario';

export const SINGLE_PAYMENT_METHODS: SinglePaymentMethod[] = [
  'Efectivo',
  'Tarjeta',
  'Transferencia',
  'Pago Móvil',
];

export const BLUEPRINT_LIMITS = {
  NAME_MAX: 80,
  UNIT_MAX: 24,
  PHONE_MAX: 30,
  PREFERENCES_MAX: 200,
  SUMMARY_MAX: 300,
  CODE_MAX: 24,
  ORDER_ITEMS_MAX: 10,
  PAYMENT_SPLITS_MAX: 4,
} as const;

export interface PaymentSplit {
  method: SinglePaymentMethod;
  amount: number;
}

export interface StandProfile {
  id: string;
  ownerId: string;
  name: string;
  dailyGoal: number;
  currency: CurrencyCode;
  seeded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ComboItem {
  id: string;
  ownerId: string;
  name: string;
  category: ComboCategory;
  price: number;
  cost: number;
  imageKey: ComboImageKey;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Customer {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  favoriteCombo: string;
  preferences: string;
  visitsCount: number;
  totalSpent: number;
  loyaltyTier: LoyaltyTier;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderLineItem {
  comboId: string;
  comboName: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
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
  paymentSplits?: PaymentSplit[];
  channel: OrderChannel;
  status: OrderStatus;
  hourSlot: number;
  dateKey: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Promotion {
  id: string;
  ownerId: string;
  title: string;
  code: string;
  discountPercent: number;
  targetTier: PromoTargetTier;
  active: boolean;
  redemptions: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  unit: string;
  currentStock: number;
  minStock: number;
  peakDemandPerHour: number;
  supplier: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const COMBO_IMAGES: Record<ComboImageKey, string> = {
  burger: '/src/assets/images/combo_burger_clasica_1796777341631.jpg',
  hotdog: '/src/assets/images/combo_perro_especial_1796777342921.jpg',
  pollo: '/src/assets/images/combo_crujiente_pollo_1796777342232.jpg',
  papas: '/src/assets/images/combo_papas_acompanamiento_1796778072375.jpg',
  bebida: '/src/assets/images/combo_bebidas_malteada_1796778072650.jpg',
  custom: '/src/assets/images/hero_fast_food_stand_1796777342216.jpg',
};

export interface FoodTemplate {
  id: string;
  name: string;
  category: ComboCategory;
  price: number;
  cost: number;
  imageKey: ComboImageKey;
  description: string;
}

export const FAST_FOOD_MENU_TEMPLATES: FoodTemplate[] = [
  {
    id: 'tpl_burger_clasica',
    name: 'Hamburguesa Clásica con Papas',
    category: 'Hamburguesas',
    price: 380,
    cost: 135,
    imageKey: 'burger',
    description: 'Carne a la plancha, queso cheddar, lechuga, tomate y papas fritas.',
  },
  {
    id: 'tpl_burger_doble_smash',
    name: 'Combo Doble Smash & Tocino',
    category: 'Hamburguesas',
    price: 495,
    cost: 185,
    imageKey: 'burger',
    description: 'Doble carne smash, doble cheddar, tocino crujiente, aderezo de la casa y papas.',
  },
  {
    id: 'tpl_burger_bbq',
    name: 'Hamburguesa BBQ Crispy',
    category: 'Hamburguesas',
    price: 460,
    cost: 165,
    imageKey: 'burger',
    description: 'Carne 150g, aros de cebolla dorados, salsa BBQ ahumada y queso americano.',
  },
  {
    id: 'tpl_hotdog_clasico',
    name: 'Hot Dog Clásico Americano',
    category: 'Hot Dogs',
    price: 240,
    cost: 80,
    imageKey: 'hotdog',
    description: 'Salchicha de res asada en pan brioche con mostaza, cátsup y pepinillos.',
  },
  {
    id: 'tpl_hotdog_bacon',
    name: 'Combo Perro Bacon & Cebolla',
    category: 'Hot Dogs',
    price: 345,
    cost: 120,
    imageKey: 'hotdog',
    description: 'Hot dog artesanal con tocino picado, cebolla caramelizada y papas sazonadas.',
  },
  {
    id: 'tpl_pollo_crujiente',
    name: 'Burger de Pollo Crujiente',
    category: 'Pollo',
    price: 425,
    cost: 150,
    imageKey: 'pollo',
    description: 'Pechuga empanizada extra crocante, ensalada fresca, salsa ranch y papas gajo.',
  },
  {
    id: 'tpl_tenders_pollo',
    name: 'Tenders de Pollo + Papas Gajo',
    category: 'Pollo',
    price: 440,
    cost: 155,
    imageKey: 'pollo',
    description: '5 tiras de pollo sazonadas acompañadas de papas gajo y dos aderezos.',
  },
  {
    id: 'tpl_papas_aros',
    name: 'Papas Fritas + Aros de Cebolla',
    category: 'Acompañamientos',
    price: 215,
    cost: 60,
    imageKey: 'papas',
    description: 'Canasta mixta de papas a la francesa crujientes y aros de cebolla dorados.',
  },
  {
    id: 'tpl_refresco_artesanal',
    name: 'Refresco Artesanal 500ml',
    category: 'Bebidas',
    price: 95,
    cost: 28,
    imageKey: 'bebida',
    description: 'Bebida gasificada bien fría con hielo y rodaja de limón.',
  },
  {
    id: 'tpl_malteada_choco',
    name: 'Malteada Clásica Chocolate',
    category: 'Bebidas',
    price: 225,
    cost: 70,
    imageKey: 'bebida',
    description: 'Helado cremoso batido con jarabe de cacao y crema batida.',
  },
];

export function formatMoney(amount: number, currency: CurrencyCode = 'DOP'): string {
  if (currency === 'DOP') {
    const formatted = new Intl.NumberFormat('es-DO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
    return `RD$ ${formatted}`;
  }
  const localeMap: Record<Exclude<CurrencyCode, 'DOP'>, string> = {
    MXN: 'es-MX',
    USD: 'en-US',
    COP: 'es-CO',
    EUR: 'es-ES',
  };
  return new Intl.NumberFormat(localeMap[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'COP' ? 0 : 2,
    maximumFractionDigits: currency === 'COP' ? 0 : 2,
  }).format(amount);
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

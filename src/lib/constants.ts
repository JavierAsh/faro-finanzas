import type { AccountType, Category, Currency, Frequency, HomeCardId } from '../types';

export const APP_NAME = 'Marea';
export const APP_TAGLINE = 'Tus finanzas, con rumbo.';
export const DATA_SCHEMA_VERSION = 1;

export const STORAGE_PREFIX = 'marea:';
export const LEGACY_STORAGE_PREFIX = 'faro:';
export const THEME_KEY = 'marea:theme';
export const LEGACY_THEME_KEY = 'faro:theme';

export const HOME_CARD_DEFAULT: HomeCardId[] = ['accounts', 'recent'];

export const HOME_CARD_OPTIONS: { id: HomeCardId; label: string; description: string }[] = [
  { id: 'accounts', label: 'Tus cuentas', description: 'Saldos actuales y acceso rápido' },
  {
    id: 'recent',
    label: 'Movimientos recientes',
    description: 'Últimos ingresos, egresos y envíos',
  },
  {
    id: 'calculator',
    label: 'Calculadora de conversión',
    description: 'Calcula tasas y comparte tus datos de pago',
  },
  {
    id: 'categories',
    label: 'Egresos por categoría',
    description: 'Gráfica del mes por categoría',
  },
  {
    id: 'cashflow',
    label: 'Flujo de los últimos 6 meses',
    description: 'Ingresos vs. egresos comparados',
  },
  { id: 'budgets', label: 'Presupuestos', description: 'Progreso de tus límites mensuales' },
  {
    id: 'upcoming',
    label: 'Próximos vencimientos',
    description: 'Pagos e ingresos recurrentes cercanos',
  },
  {
    id: 'alerts',
    label: 'Para no olvidar',
    description: 'Recordatorios de deudas, Cashea y garantías',
  },
];

/** Tasas de respaldo (1 USD = X; USDT equivale a 1 USD con vesRate paralelo). Se actualizan desde ve.dolarapi.com. */
export const DEFAULT_CURRENCIES: Currency[] = [
  {
    code: 'USD',
    name: 'Dólar estadounidense',
    symbol: '$',
    usdRate: 1,
    enabled: true,
    decimals: 2,
  },
  {
    code: 'VES',
    name: 'Bolívar venezolano',
    symbol: 'Bs.',
    usdRate: 939.5581,
    enabled: true,
    decimals: 2,
  },
  { code: 'EUR', name: 'Euro', symbol: '€', usdRate: 0.927, enabled: true, decimals: 2 },
  {
    code: 'USDT',
    name: 'Tether',
    symbol: 'USDT',
    usdRate: 1,
    vesRate: 1061.3053,
    enabled: true,
    suffix: true,
    decimals: 2,
  },
  {
    code: 'USDC',
    name: 'USD Coin',
    symbol: 'USDC',
    usdRate: 1,
    enabled: false,
    suffix: true,
    decimals: 2,
  },
];

export const EXTRA_CURRENCIES: Currency[] = [
  {
    code: 'COP',
    name: 'Peso colombiano',
    symbol: 'COP$',
    usdRate: 4000,
    enabled: false,
    decimals: 0,
  },
  { code: 'BRL', name: 'Real brasileño', symbol: 'R$', usdRate: 5.4, enabled: false, decimals: 2 },
  {
    code: 'ARS',
    name: 'Peso argentino',
    symbol: 'AR$',
    usdRate: 1200,
    enabled: false,
    decimals: 2,
  },
  { code: 'CLP', name: 'Peso chileno', symbol: 'CLP$', usdRate: 950, enabled: false, decimals: 0 },
  { code: 'PEN', name: 'Sol peruano', symbol: 'S/', usdRate: 3.75, enabled: false, decimals: 2 },
];

export const COLOR_PALETTE = [
  '#1552DC',
  '#0E9F6E',
  '#14B8A6',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#A855F7',
  '#EC4899',
  '#F43F5E',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#84CC16',
  '#64748B',
];

export interface AccountTypeMeta {
  label: string;
  icon: string;
  color: string;
  hint: string;
}

export const ACCOUNT_TYPES: Record<AccountType, AccountTypeMeta> = {
  bank: {
    label: 'Cuenta bancaria',
    icon: 'landmark',
    color: '#3B82F6',
    hint: 'Banesco, Mercantil, Banco de Venezuela…',
  },
  cash: { label: 'Efectivo', icon: 'banknote', color: '#F59E0B', hint: 'Dinero en físico' },
  wallet: {
    label: 'Billetera digital',
    icon: 'smartphone',
    color: '#8B5CF6',
    hint: 'Zinli, Binance Pay, PayPal…',
  },
  savings: {
    label: 'Ahorros',
    icon: 'piggy-bank',
    color: '#0E9F6E',
    hint: 'Fondo de ahorro o encaje',
  },
  credit: {
    label: 'Tarjeta de crédito',
    icon: 'credit-card',
    color: '#EF4444',
    hint: 'Usa saldo negativo si tienes deuda',
  },
  investment: {
    label: 'Inversión',
    icon: 'trending-up',
    color: '#14B8A6',
    hint: 'Acciones, bonos, fondos',
  },
  crypto: { label: 'Cripto', icon: 'bitcoin', color: '#F97316', hint: 'USDT, USDC, BTC…' },
};

export const ACCOUNT_ICON_OPTIONS = [
  'landmark',
  'wallet',
  'banknote',
  'piggy-bank',
  'credit-card',
  'trending-up',
  'bitcoin',
  'circle-dollar-sign',
  'smartphone',
  'coins',
];

export const DEFAULT_CATEGORIES: Category[] = [
  // Gastos
  {
    id: 'cat-food',
    name: 'Alimentación',
    type: 'expense',
    emoji: 'shopping-cart',
    color: '#F59E0B',
    isDefault: true,
  },
  {
    id: 'cat-transport',
    name: 'Transporte',
    type: 'expense',
    emoji: 'car',
    color: '#3B82F6',
    isDefault: true,
  },
  {
    id: 'cat-housing',
    name: 'Vivienda',
    type: 'expense',
    emoji: 'home',
    color: '#8B5CF6',
    isDefault: true,
  },
  {
    id: 'cat-services',
    name: 'Servicios',
    type: 'expense',
    emoji: 'lightbulb',
    color: '#06B6D4',
    isDefault: true,
  },
  {
    id: 'cat-health',
    name: 'Salud',
    type: 'expense',
    emoji: 'stethoscope',
    color: '#EF4444',
    isDefault: true,
  },
  {
    id: 'cat-education',
    name: 'Educación',
    type: 'expense',
    emoji: 'book-open',
    color: '#6366F1',
    isDefault: true,
  },
  {
    id: 'cat-leisure',
    name: 'Ocio',
    type: 'expense',
    emoji: 'party-popper',
    color: '#EC4899',
    isDefault: true,
  },
  {
    id: 'cat-shopping',
    name: 'Compras',
    type: 'expense',
    emoji: 'shopping-bag',
    color: '#F97316',
    isDefault: true,
  },
  {
    id: 'cat-family',
    name: 'Familia',
    type: 'expense',
    emoji: 'users',
    color: '#14B8A6',
    isDefault: true,
  },
  {
    id: 'cat-pets',
    name: 'Mascotas',
    type: 'expense',
    emoji: 'paw-print',
    color: '#A855F7',
    isDefault: true,
  },
  {
    id: 'cat-debt',
    name: 'Pago de deudas',
    type: 'expense',
    emoji: 'credit-card',
    color: '#64748B',
    isDefault: true,
  },
  {
    id: 'cat-delivery',
    name: 'Cafés y delivery',
    type: 'expense',
    emoji: 'coffee',
    color: '#D97706',
    isDefault: true,
  },
  {
    id: 'cat-fuel',
    name: 'Gasolina',
    type: 'expense',
    emoji: 'fuel',
    color: '#0284C7',
    isDefault: true,
  },
  {
    id: 'cat-subscriptions',
    name: 'Suscripciones',
    type: 'expense',
    emoji: 'tv',
    color: '#7C3AED',
    isDefault: true,
  },
  {
    id: 'cat-tech',
    name: 'Tecnología',
    type: 'expense',
    emoji: 'smartphone',
    color: '#2563EB',
    isDefault: true,
  },
  {
    id: 'cat-personal',
    name: 'Cuidado personal',
    type: 'expense',
    emoji: 'sparkles',
    color: '#DB2777',
    isDefault: true,
  },
  {
    id: 'cat-travel',
    name: 'Viajes',
    type: 'expense',
    emoji: 'plane',
    color: '#0D9488',
    isDefault: true,
  },
  {
    id: 'cat-taxes',
    name: 'Impuestos y comisiones',
    type: 'expense',
    emoji: 'percent',
    color: '#475569',
    isDefault: true,
  },
  {
    id: 'cat-insurance',
    name: 'Seguros',
    type: 'expense',
    emoji: 'shield-check',
    color: '#059669',
    isDefault: true,
  },
  {
    id: 'cat-other',
    name: 'Otros',
    type: 'expense',
    emoji: 'package',
    color: '#94A3B8',
    isDefault: true,
  },
  // Ingresos
  {
    id: 'cat-salary',
    name: 'Salario',
    type: 'income',
    emoji: 'briefcase',
    color: '#0E9F6E',
    isDefault: true,
  },
  {
    id: 'cat-freelance',
    name: 'Freelance',
    type: 'income',
    emoji: 'laptop',
    color: '#3B82F6',
    isDefault: true,
  },
  {
    id: 'cat-remittances',
    name: 'Remesas',
    type: 'income',
    emoji: 'globe',
    color: '#F59E0B',
    isDefault: true,
  },
  {
    id: 'cat-sales',
    name: 'Ventas',
    type: 'income',
    emoji: 'tag',
    color: '#EC4899',
    isDefault: true,
  },
  {
    id: 'cat-collections',
    name: 'Cobros',
    type: 'income',
    emoji: 'handshake',
    color: '#14B8A6',
    isDefault: true,
  },
  {
    id: 'cat-interest',
    name: 'Intereses',
    type: 'income',
    emoji: 'trending-up',
    color: '#8B5CF6',
    isDefault: true,
  },
  {
    id: 'cat-bonus',
    name: 'Bonos',
    type: 'income',
    emoji: 'gift',
    color: '#F97316',
    isDefault: true,
  },
  {
    id: 'cat-refunds',
    name: 'Reembolsos',
    type: 'income',
    emoji: 'hand-coins',
    color: '#06B6D4',
    isDefault: true,
  },
  {
    id: 'cat-dividends',
    name: 'Dividendos y cripto',
    type: 'income',
    emoji: 'badge-dollar',
    color: '#6366F1',
    isDefault: true,
  },
  {
    id: 'cat-other-income',
    name: 'Otros ingresos',
    type: 'income',
    emoji: 'plus-circle',
    color: '#94A3B8',
    isDefault: true,
  },
];

export const FREQUENCIES: { value: Frequency; label: string; short: string }[] = [
  { value: 'daily', label: 'Diario', short: 'Diario' },
  { value: 'weekly', label: 'Semanal', short: 'Semanal' },
  { value: 'biweekly', label: 'Quincenal', short: 'Quincenal' },
  { value: 'monthly', label: 'Mensual', short: 'Mensual' },
  { value: 'yearly', label: 'Anual', short: 'Anual' },
];

export const FREQUENCY_LABEL: Record<Frequency, string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
  yearly: 'Anual',
};

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

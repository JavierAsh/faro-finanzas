import {
  ArrowLeftRight,
  BarChart3,
  HandCoins,
  History,
  LayoutDashboard,
  LifeBuoy,
  type LucideIcon,
  PiggyBank,
  Repeat,
  Settings,
  ShoppingCart,
  Tags,
  Target,
  Wallet,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  description: string;
  end?: boolean;
}

export const NAV_MAIN: NavItem[] = [
  {
    to: '/',
    label: 'Inicio',
    icon: LayoutDashboard,
    description: 'Resumen de tu dinero, en un vistazo.',
    end: true,
  },
  {
    to: '/transactions',
    label: 'Movimientos',
    icon: ArrowLeftRight,
    description: 'Todos tus ingresos, gastos y transferencias.',
  },
  {
    to: '/accounts',
    label: 'Cuentas',
    icon: Wallet,
    description: 'Bancos, efectivo, billeteras y cripto.',
  },
  {
    to: '/budgets',
    label: 'Presupuestos',
    icon: PiggyBank,
    description: 'Límites mensuales por categoría.',
  },
  { to: '/goals', label: 'Metas', icon: Target, description: 'Ahorra con un propósito claro.' },
  {
    to: '/debts',
    label: 'Deudas y cobros',
    icon: HandCoins,
    description: 'Lo que te deben y lo que debes.',
  },
  {
    to: '/analytics',
    label: 'Analíticas',
    icon: BarChart3,
    description: 'Entiende tus hábitos financieros.',
  },
  {
    to: '/recurring',
    label: 'Recurrentes',
    icon: Repeat,
    description: 'Pagos e ingresos que se repiten.',
  },
  {
    to: '/shopping',
    label: 'Lista de compras',
    icon: ShoppingCart,
    description: 'Calcula tu mercado y registra el gasto.',
  },
];

export const NAV_SETTINGS: NavItem[] = [
  {
    to: '/categories',
    label: 'Categorías',
    icon: Tags,
    description: 'Organiza tus movimientos a tu manera.',
  },
  {
    to: '/settings',
    label: 'Ajustes',
    icon: Settings,
    description: 'Monedas, tasas, apariencia y datos.',
  },
  {
    to: '/changelog',
    label: 'Novedades',
    icon: History,
    description: 'Historial de mejoras y cambios de Marea.',
  },
  {
    to: '/support',
    label: 'Soporte',
    icon: LifeBuoy,
    description: 'Preguntas frecuentes, diagnóstico y contacto.',
  },
];

export const NAV_MOBILE_MORE: NavItem[] = [
  ...NAV_MAIN.filter((i) =>
    ['/budgets', '/goals', '/debts', '/analytics', '/recurring', '/shopping'].includes(i.to),
  ),
  ...NAV_SETTINGS,
];

export function findNavMeta(pathname: string): { title: string; description: string } {
  const all = [...NAV_MAIN, ...NAV_SETTINGS];
  const match = all
    .slice()
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) =>
      item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
    );
  return {
    title: match?.label ?? 'Marea',
    description: match?.description ?? 'Tus finanzas, con rumbo.',
  };
}

export const MORE_PATHS = NAV_MOBILE_MORE.map((i) => i.to);

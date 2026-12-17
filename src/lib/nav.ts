import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  HandCoins,
  History,
  LayoutDashboard,
  LifeBuoy,
  type LucideIcon,
  PiggyBank,
  Repeat,
  Settings,
  ShieldCheck,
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

export const NAV_PRIMARY: NavItem[] = [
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
    description: 'Todos tus ingresos, egresos y transferencias.',
  },
  {
    to: '/accounts',
    label: 'Cuentas',
    icon: Wallet,
    description: 'Bancos, efectivo, billeteras y cripto.',
  },
  {
    to: '/analytics',
    label: 'Analíticas',
    icon: BarChart3,
    description: 'Entiende tus hábitos financieros.',
  },
];

export const NAV_PLANNING: NavItem[] = [
  {
    to: '/cashea',
    label: 'Cashea',
    icon: CalendarClock,
    description: 'Control de compras, iniciales y cuotas quincenales.',
  },
  {
    to: '/budgets',
    label: 'Presupuestos',
    icon: PiggyBank,
    description: 'Límites mensuales por categoría.',
  },
  {
    to: '/goals',
    label: 'Metas',
    icon: Target,
    description: 'Ahorra con un propósito claro.',
  },
  {
    to: '/debts',
    label: 'Deudas y cobros',
    icon: HandCoins,
    description: 'Lo que te deben y lo que debes.',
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
    description: 'Calcula tu mercado y registra el egreso.',
  },
  {
    to: '/warranties',
    label: 'Garantías',
    icon: ShieldCheck,
    description: 'Controla vencimientos de garantías de productos.',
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
];

export const NAV_HELP: NavItem[] = [
  {
    to: '/guide',
    label: 'Manual y guía',
    icon: BookOpen,
    description: 'Guía paso a paso para aprovechar cada sección.',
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

export const NAV_MAIN: NavItem[] = [...NAV_PRIMARY, ...NAV_PLANNING];

export const NAV_MOBILE_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Control y finanzas',
    items: [...NAV_PLANNING, NAV_PRIMARY.find((i) => i.to === '/analytics')!],
  },
  {
    label: 'Configuración y ayuda',
    items: [...NAV_SETTINGS, ...NAV_HELP],
  },
];

export const NAV_MOBILE_MORE: NavItem[] = NAV_MOBILE_GROUPS.flatMap((g) => g.items);

export function findNavMeta(pathname: string): { title: string; description: string } {
  const all = [...NAV_MAIN, ...NAV_SETTINGS, ...NAV_HELP];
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

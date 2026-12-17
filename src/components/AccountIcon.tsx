import {
  Banknote,
  Bitcoin,
  CircleDollarSign,
  Coins,
  CreditCard,
  Landmark,
  type LucideIcon,
  PiggyBank,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getIconEntry } from '../lib/icons';
import { cn, colorAlpha } from '../lib/utils';
import { BankLogo } from './BankLogo';

const ICONS: Record<string, LucideIcon> = {
  landmark: Landmark,
  wallet: Wallet,
  banknote: Banknote,
  'piggy-bank': PiggyBank,
  'credit-card': CreditCard,
  'trending-up': TrendingUp,
  bitcoin: Bitcoin,
  'circle-dollar-sign': CircleDollarSign,
  smartphone: Smartphone,
  coins: Coins,
};

export function AccountIcon({
  icon,
  bankId,
  color,
  size = 'md',
  className,
}: {
  icon: string;
  bankId?: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  if (bankId) {
    return <BankLogo bankId={bankId} color={color} size={size} className={className} />;
  }
  const Icon = ICONS[icon] ?? Wallet;
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
    md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
  }[size];
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', sizes.box, className)}
      style={{ backgroundColor: colorAlpha(color, 0.16), color }}
    >
      <Icon className={sizes.icon} strokeWidth={2.2} />
    </span>
  );
}

/** Icono vectorial plano para categorías, metas o avisos (compatible con emojis heredados). */
export function CategoryIcon({
  icon,
  className,
  strokeWidth = 2.1,
}: {
  icon: string;
  className?: string;
  strokeWidth?: number;
}) {
  const { icon: Icon } = getIconEntry(icon);
  return (
    <Icon
      className={cn('size-4 shrink-0', className)}
      strokeWidth={strokeWidth}
      aria-hidden="true"
    />
  );
}

/** Insignia con icono vectorial de categoría / meta adaptado al tema de Marea. */
export function EmojiBadge({
  emoji,
  color,
  size = 'md',
  className,
}: {
  emoji: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const { icon: Icon } = getIconEntry(emoji);
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4' },
    md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
  }[size];
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center', sizes.box, className)}
      style={{ backgroundColor: colorAlpha(color, 0.16), color }}
    >
      <Icon className={sizes.icon} strokeWidth={2.15} aria-hidden="true" />
    </span>
  );
}

import {
  Banknote,
  Bitcoin,
  CircleDollarSign,
  Coins,
  CreditCard,
  Landmark,
  PiggyBank,
  Smartphone,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { colorAlpha, cn } from '../lib/utils';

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
  color,
  size = 'md',
  className,
}: {
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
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

/** Círculo con emoji de categoría / meta */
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
  const sizes = {
    sm: 'h-8 w-8 rounded-lg text-[15px]',
    md: 'h-10 w-10 rounded-xl text-lg',
    lg: 'h-12 w-12 rounded-2xl text-2xl',
  }[size];
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center leading-none', sizes, className)}
      style={{ backgroundColor: colorAlpha(color, 0.16) }}
    >
      {emoji}
    </span>
  );
}

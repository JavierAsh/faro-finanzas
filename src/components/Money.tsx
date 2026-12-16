import { type FormatMoneyOptions, formatMoney } from '../lib/utils';
import { useApp } from '../store/AppProvider';

interface MoneyProps extends FormatMoneyOptions {
  value: number;
  currency: string;
  className?: string;
  /** Fuerza mostrar el monto aunque los saldos estén ocultos (formularios, etc.) */
  reveal?: boolean;
}

export function Money({ value, currency, className, reveal, ...opts }: MoneyProps) {
  const { state } = useApp();
  if (!state) return null;
  const hidden = !reveal && state.settings.hideBalances;
  const text = hidden ? '••••••' : formatMoney(value, currency, state.settings.currencies, opts);
  return <span className={className}>{text}</span>;
}

import type { Transaction } from '../types';
import { useApp } from '../store/AppProvider';
import { describeTransaction } from '../lib/finance';
import { formatDateShort } from '../lib/finance';
import { cn } from '../lib/utils';
import { EmojiBadge } from './AccountIcon';
import { Money } from './Money';

export function TransactionRow({
  tx,
  onClick,
  showDate = false,
  className,
}: {
  tx: Transaction;
  onClick?: () => void;
  showDate?: boolean;
  className?: string;
}) {
  const { state } = useApp();
  if (!state) return null;

  const info = describeTransaction(tx, state);
  const fromAccount = state.accounts.find((a) => a.id === tx.accountId);
  const toAccount = state.accounts.find((a) => a.id === tx.toAccountId);
  const category = state.categories.find((c) => c.id === tx.categoryId);

  let subtitle: string;
  if (tx.type === 'transfer') {
    subtitle = `${fromAccount?.name ?? 'Cuenta'} → ${toAccount?.name ?? 'Cuenta'}`;
  } else {
    subtitle = `${category?.name ?? 'Sin categoría'} · ${fromAccount?.name ?? 'Cuenta'}`;
  }
  if (showDate) {
    subtitle += ` · ${formatDateShort(tx.date)}`;
  }

  const isIncome = tx.type === 'income';
  const isTransfer = tx.type === 'transfer';
  const amountValue = tx.type === 'expense' ? -tx.amount : tx.amount;
  const amountCls = cn(
    'text-[13.5px] font-extrabold tabular-nums whitespace-nowrap',
    isIncome ? 'text-primary' : isTransfer ? 'text-info' : 'text-text',
  );

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors',
        onClick ? 'focus-ring cursor-pointer hover:bg-surface-2' : 'cursor-default',
        className,
      )}
    >
      <EmojiBadge emoji={info.emoji} color={info.color} size="md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] leading-tight font-bold text-text">{info.title}</div>
        <div className="mt-0.5 truncate text-[11.5px] leading-tight font-semibold text-muted">
          {subtitle}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <Money
          value={amountValue}
          currency={tx.currency}
          className={amountCls}
          signed={isIncome}
        />
        {isTransfer && tx.toCurrency && tx.toCurrency !== tx.currency && tx.toAmount !== undefined && (
          <div className="mt-0.5 text-[10.5px] font-semibold text-faint">
            <Money value={tx.toAmount} currency={tx.toCurrency} /> recibidos
          </div>
        )}
      </div>
    </button>
  );
}

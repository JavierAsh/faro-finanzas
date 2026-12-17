import { Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { describeTransaction, formatDateShort, txFee } from '../lib/finance';
import { cn } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Transaction } from '../types';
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

  const fee = txFee(tx);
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
  const amountValue = tx.type === 'expense' ? -(tx.amount + fee) : tx.amount;
  const amountCls = cn(
    'text-sm font-extrabold tabular-nums [overflow-wrap:anywhere]',
    isIncome ? 'text-positive' : isTransfer ? 'text-primary' : 'text-text',
  );

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors',
        onClick ? 'focus-ring cursor-pointer hover:bg-surface-2' : 'cursor-default',
        className,
      )}
    >
      <EmojiBadge emoji={info.emoji} color={info.color} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm leading-tight font-bold text-text">{info.title}</span>
          {tx.warrantyId && (
            <ShieldCheck className="size-3.5 shrink-0 text-positive" aria-label="Con garantía" />
          )}
          {tx.hasReceipt && (
            <ImageIcon className="size-3.5 shrink-0 text-primary" aria-label="Con comprobante" />
          )}
        </div>
        <div className="mt-0.5 truncate text-xs leading-tight font-semibold text-muted">
          {subtitle}
        </div>
      </div>
      <div className="max-w-[48%] text-right">
        <Money value={amountValue} currency={tx.currency} className={amountCls} signed={isIncome} />
        {fee > 0 && (
          <div className="mt-0.5 text-[10.5px] font-semibold text-faint">
            {isTransfer ? (
              <>
                Com. <Money value={fee} currency={tx.currency} />
              </>
            ) : (
              <>
                <Money value={tx.amount} currency={tx.currency} /> +{' '}
                <Money value={fee} currency={tx.currency} /> com.
              </>
            )}
          </div>
        )}
        {isTransfer &&
          tx.toCurrency &&
          tx.toCurrency !== tx.currency &&
          tx.toAmount !== undefined && (
            <div className="mt-0.5 text-[10.5px] font-semibold text-faint">
              <Money value={tx.toAmount} currency={tx.toCurrency} /> recibidos
            </div>
          )}
      </div>
    </button>
  );
}

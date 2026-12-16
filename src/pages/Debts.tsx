import { CalendarDays, HandCoins, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DebtModal, DebtPaymentModal } from '../components/DebtModals';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar, Segmented } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import {
  daysUntil,
  debtPaid,
  debtRemaining,
  formatDateShort,
  isDebtOverdue,
  isDebtPaid,
  toBase,
} from '../lib/finance';
import { cn, colorAlpha, formatMoney, initials } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Debt, DebtType } from '../types';

const AVATAR_COLORS = [
  '#0E9F6E',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#6366F1',
];

function avatarColor(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export default function Debts() {
  const { state } = useApp();
  const [tab, setTab] = useState<DebtType>('receivable');
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;

  const list = useMemo(() => {
    const filtered = state0.debts.filter((d) => d.type === tab);
    return filtered.slice().sort((a, b) => {
      const aPaid = isDebtPaid(a);
      const bPaid = isDebtPaid(b);
      if (aPaid !== bPaid) return aPaid ? 1 : -1;
      const aDate = a.dueDate ?? '9999-12-31';
      const bDate = b.dueDate ?? '9999-12-31';
      return aDate < bDate ? -1 : aDate > bDate ? 1 : 0;
    });
  }, [state0.debts, tab]);

  const stats = useMemo(() => {
    const ofTab = state0.debts.filter((d) => d.type === tab);
    let pending = 0;
    let openCount = 0;
    let overdueCount = 0;
    let paidCount = 0;
    for (const d of ofTab) {
      if (isDebtPaid(d)) {
        paidCount++;
      } else {
        openCount++;
        pending += toBase(debtRemaining(d), d.currency, state0);
        const overdue = isDebtOverdue(d);
        if (overdue) overdueCount++;
      }
    }
    return { pending, openCount, overdueCount, paidCount };
  }, [state0, tab]);

  const openNew = () => {
    setEditing(null);
    setDebtModalOpen(true);
  };
  const openEdit = (d: Debt) => {
    setEditing(d);
    setDebtModalOpen(true);
  };
  const openPayment = (d: Debt) => {
    setPayingDebt(d);
    setPaymentOpen(true);
  };

  const isReceivable = tab === 'receivable';

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<DebtType>
          value={tab}
          onChange={setTab}
          className="sm:max-w-xs"
          options={[
            { value: 'receivable', label: 'Me deben' },
            { value: 'payable', label: 'Debo' },
          ]}
        />
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          {isReceivable ? 'Nuevo cobro pendiente' : 'Nueva deuda'}
        </Button>
      </div>

      {/* Resumen */}
      <section className="card grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
        <div>
          <div className="text-[11.5px] font-bold tracking-wide text-faint uppercase">
            {isReceivable ? 'Total por cobrar' : 'Total por pagar'}
          </div>
          <div className="mt-1 text-[26px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[30px]">
            <Money value={stats.pending} currency={base} />
          </div>
          <div className="mt-1.5 text-[11.5px] font-semibold text-muted">
            Convertido a {base} con las tasas actuales
          </div>
        </div>
        <div className="flex flex-col justify-center gap-1 border-t border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
          <div className="text-[11.5px] font-bold tracking-wide text-faint uppercase">
            Pendientes
          </div>
          <div className="text-[22px] font-extrabold text-text">{stats.openCount}</div>
          <div className="text-[11.5px] font-semibold text-muted">
            {stats.paidCount} ya {stats.paidCount === 1 ? 'saldado' : 'saldados'}
          </div>
        </div>
        <div className="flex flex-col justify-center gap-1 border-t border-border pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
          <div className="text-[11.5px] font-bold tracking-wide text-faint uppercase">Vencidas</div>
          <div
            className={cn(
              'text-[22px] font-extrabold',
              stats.overdueCount > 0 ? 'text-danger' : 'text-text',
            )}
          >
            {stats.overdueCount}
          </div>
          <div className="text-[11.5px] font-semibold text-muted">
            {stats.overdueCount > 0 ? 'Requieren tu atención' : 'Todo al día'}
          </div>
        </div>
      </section>

      {list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<HandCoins className="h-6 w-6" />}
            title={isReceivable ? 'Nadie te debe nada por ahora' : 'No tienes deudas registradas'}
            description={
              isReceivable
                ? 'Cuando prestes dinero o vendas a plazos, regístralo aquí para no perder la cuenta de quién te debe y cuánto te falta por cobrar.'
                : 'Si tienes un préstamo o una compra a crédito, regístrala aquí y lleva el control de tus abonos.'
            }
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" />
                {isReceivable ? 'Registrar cobro pendiente' : 'Registrar deuda'}
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((d) => {
            const paid = debtPaid(d);
            const remaining = debtRemaining(d);
            const settled = isDebtPaid(d);
            const overdue = isDebtOverdue(d);
            const pct = d.amount > 0 ? Math.min(100, (paid / d.amount) * 100) : 0;
            const aColor = avatarColor(d.person);
            const diff = d.dueDate ? daysUntil(d.dueDate) : null;

            return (
              <article key={d.id} className="card flex flex-col p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold"
                    style={{ backgroundColor: colorAlpha(aColor, 0.16), color: aColor }}
                  >
                    {initials(d.person)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-[15px] leading-tight font-extrabold text-text">
                        {d.person}
                      </h3>
                      {settled ? (
                        <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-primary">
                          Saldada
                        </span>
                      ) : overdue ? (
                        <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-extrabold text-danger">
                          Vencida
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-extrabold text-amber">
                          Pendiente
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11.5px] font-semibold text-muted">
                      {d.description || (isReceivable ? 'Cobro pendiente' : 'Deuda')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(d)}
                    aria-label={`Editar ${d.person}`}
                    className="focus-ring flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <Money
                      value={remaining}
                      currency={d.currency}
                      className={cn(
                        'text-[24px] leading-none font-extrabold tracking-tight',
                        settled ? 'text-muted' : 'text-text',
                      )}
                    />
                    <span className="text-[11.5px] font-semibold text-muted">
                      de <Money value={d.amount} currency={d.currency} />
                    </span>
                  </div>
                  <div className="mt-3">
                    <ProgressBar
                      value={pct}
                      height={8}
                      color={settled ? 'var(--primary)' : overdue ? 'var(--danger)' : 'var(--info)'}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11.5px] font-semibold">
                    <span className="text-muted">
                      {settled
                        ? 'Pagado completo'
                        : isReceivable
                          ? `Cobrado ${Math.round(pct)}%`
                          : `Abonado ${Math.round(pct)}%`}
                    </span>
                    {d.payments.length > 0 && (
                      <span className="text-faint">
                        {d.payments.length} pago{d.payments.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </div>

                {d.dueDate && (
                  <div
                    className={cn(
                      'mt-4 flex items-center gap-1.5 text-[11.5px] font-bold',
                      settled
                        ? 'text-faint'
                        : overdue
                          ? 'text-danger'
                          : diff !== null && diff <= 7
                            ? 'text-amber'
                            : 'text-muted',
                    )}
                  >
                    <CalendarDays className="h-3.5 w-3.5" />
                    {settled ? (
                      <>Vencía el {formatDateShort(d.dueDate)}</>
                    ) : overdue ? (
                      <>
                        Vencida hace {Math.abs(diff ?? 0)} día{Math.abs(diff ?? 0) === 1 ? '' : 's'}{' '}
                        ({formatDateShort(d.dueDate)})
                      </>
                    ) : diff === 0 ? (
                      <>Vence hoy ({formatDateShort(d.dueDate)})</>
                    ) : (
                      <>
                        Vence el {formatDateShort(d.dueDate)}
                        {diff !== null && diff <= 7
                          ? ` · en ${diff} día${diff === 1 ? '' : 's'}`
                          : ''}
                      </>
                    )}
                  </div>
                )}

                {!settled && (
                  <div className="mt-4 flex gap-2">
                    <Button variant="soft" className="flex-1" onClick={() => openPayment(d)}>
                      {isReceivable ? 'Registrar cobro' : 'Registrar abono'}
                    </Button>
                  </div>
                )}

                {d.payments.length > 0 && (
                  <div className="mt-3 border-t border-border pt-3 text-[11px] font-semibold text-faint">
                    Último pago:{' '}
                    <span className="font-bold text-muted">
                      {formatMoney(
                        [...d.payments].sort((a, b) => (a.date < b.date ? 1 : -1))[0].amount,
                        d.currency,
                        currencies,
                      )}
                    </span>{' '}
                    ·{' '}
                    {formatDateShort(
                      [...d.payments].sort((a, b) => (a.date < b.date ? 1 : -1))[0].date,
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <DebtModal
        open={debtModalOpen}
        onClose={() => {
          setDebtModalOpen(false);
          setEditing(null);
        }}
        debt={editing}
        defaultType={tab}
      />
      <DebtPaymentModal
        open={paymentOpen}
        onClose={() => {
          setPaymentOpen(false);
          setPayingDebt(null);
        }}
        debt={payingDebt}
      />
    </div>
  );
}

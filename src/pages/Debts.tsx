import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock3,
  HandCoins,
  Pencil,
  Plus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { cn, initials } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Debt, DebtPayment, DebtType } from '../types';

export default function Debts() {
  const { state } = useApp();
  const [tab, setTab] = useState<DebtType>('receivable');
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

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
  const summary = [
    {
      label: isReceivable ? 'Total por cobrar' : 'Total por pagar',
      value: <Money value={stats.pending} currency={base} />,
      detail: `En ${base} a tasas actuales`,
      icon: HandCoins,
      tone: 'bg-primary-soft text-primary',
    },
    {
      label: 'Pendientes',
      value: stats.openCount,
      detail: `${stats.paidCount} ${stats.paidCount === 1 ? 'saldada' : 'saldadas'}`,
      icon: Clock3,
      tone: 'bg-amber-soft text-amber',
    },
    {
      label: 'Vencidas',
      value: stats.overdueCount,
      detail: stats.overdueCount ? 'De las pendientes' : 'Todo al día',
      icon: stats.overdueCount ? CircleAlert : CircleCheck,
      tone: stats.overdueCount ? 'bg-danger-soft text-danger' : 'bg-positive-soft text-positive',
    },
  ];

  return (
    <div className="@container animate-fade-up space-y-5">
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
        <Segmented<DebtType>
          value={tab}
          onChange={setTab}
          className="border border-border @xl:max-w-xs"
          options={[
            {
              value: 'receivable',
              label: 'Me deben',
              icon: <ArrowDownLeft aria-hidden="true" className="h-4 w-4" />,
            },
            {
              value: 'payable',
              label: 'Debo',
              icon: <ArrowUpRight aria-hidden="true" className="h-4 w-4" />,
            },
          ]}
        />
        <Button size="lg" onClick={openNew}>
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} />
          {isReceivable ? 'Nuevo cobro pendiente' : 'Nueva deuda'}
        </Button>
      </div>

      <dl
        aria-label={isReceivable ? 'Resumen de cobros' : 'Resumen de deudas'}
        className="card grid grid-cols-2 gap-y-4 py-4 @lg:grid-cols-3 @lg:py-5"
      >
        {summary.map(({ label, value, detail, icon: Icon, tone }) => (
          <div
            key={label}
            className="relative min-w-0 border-border px-2 text-center wrap-anywhere last:border-l @max-lg:first:col-span-2 @max-lg:first:border-b @max-lg:first:pb-4 @lg:px-4 @lg:not-first:border-l @3xl:px-5 @3xl:pl-20 @3xl:text-left"
          >
            <dt className="flex items-center justify-center gap-2 text-xs font-bold text-muted @lg:flex-col @lg:text-sm @3xl:items-start">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl @3xl:absolute @3xl:top-1/2 @3xl:left-5 @3xl:h-11 @3xl:w-11 @3xl:-translate-y-1/2',
                  tone,
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4 @3xl:h-5 @3xl:w-5" />
              </span>
              {label}
            </dt>
            <dd className="mt-1 text-xl leading-tight font-extrabold tracking-tight text-text tabular-nums @3xl:text-2xl">
              {value}
            </dd>
            <dd className="mt-1 text-xs font-semibold text-muted">{detail}</dd>
          </div>
        ))}
      </dl>

      {tab === 'payable' && (
        <Link
          to="/cashea"
          className="focus-ring flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary-soft/50 px-4 py-3 text-xs font-bold text-text transition-colors hover:bg-primary-soft"
        >
          <span className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg">
              <CalendarClock className="size-4" aria-hidden="true" />
            </span>
            <span>
              ¿Compras por cuotas en Cashea? Controla inicial, fechas cada 14 días y línea
              disponible en <span className="font-extrabold text-primary">Cashea</span>.
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-extrabold text-primary">
            Abrir Cashea <ArrowRight className="size-3.5" aria-hidden="true" />
          </span>
        </Link>
      )}

      {list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<HandCoins aria-hidden="true" className="h-6 w-6" />}
            title={isReceivable ? 'No tienes cobros registrados' : 'No tienes deudas registradas'}
            description={
              isReceivable
                ? 'Registra los préstamos que hiciste y tus ventas a plazos para saber cuánto te falta por cobrar.'
                : 'Registra tus préstamos y compras a crédito para llevar la cuenta de los abonos y vencimientos.'
            }
            action={
              <Button onClick={openNew}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                {isReceivable ? 'Registrar cobro pendiente' : 'Registrar deuda'}
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {list.map((d) => {
            const paid = debtPaid(d);
            const remaining = debtRemaining(d);
            const settled = isDebtPaid(d);
            const overdue = isDebtOverdue(d);
            const pct = d.amount > 0 ? Math.min(100, (paid / d.amount) * 100) : 0;
            const diff = d.dueDate ? daysUntil(d.dueDate) : null;
            const lastPayment = d.payments.reduce<DebtPayment | undefined>(
              (latest, payment) => (!latest || payment.date >= latest.date ? payment : latest),
              undefined,
            );
            let dueLabel = '';
            if (d.dueDate && diff !== null) {
              const date = formatDateShort(d.dueDate);
              if (settled) dueLabel = `Vencía el ${date}`;
              else if (overdue)
                dueLabel = `Vencida hace ${-diff} día${diff === -1 ? '' : 's'} (${date})`;
              else if (diff === 0) dueLabel = `Vence hoy (${date})`;
              else if (diff <= 7)
                dueLabel = `Vence el ${date} · en ${diff} día${diff === 1 ? '' : 's'}`;
              else dueLabel = `Vence el ${date}`;
            }

            return (
              <article
                key={d.id}
                aria-labelledby={`debt-${d.id}`}
                className="card flex min-w-0 flex-col gap-5 p-4 wrap-anywhere sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-sm font-extrabold text-primary"
                  >
                    {initials(d.person)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h2
                        id={`debt-${d.id}`}
                        className="text-base leading-tight font-extrabold tracking-tight text-text"
                      >
                        {d.person}
                      </h2>
                      <span
                        className={cn(
                          'rounded-full px-2 py-1 text-xs font-bold',
                          settled
                            ? 'bg-positive-soft text-positive'
                            : overdue
                              ? 'bg-danger-soft text-danger'
                              : 'bg-amber-soft text-amber',
                        )}
                      >
                        {settled ? 'Saldada' : overdue ? 'Vencida' : 'Pendiente'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      {d.description || (isReceivable ? 'Cobro' : 'Deuda')}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(d)}
                    aria-label={`Editar ${d.person}`}
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>

                <div className="tabular-nums">
                  <div className="text-xs font-semibold text-muted">Saldo pendiente</div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <Money
                      value={remaining}
                      currency={d.currency}
                      className="text-2xl leading-tight font-extrabold tracking-tight text-text"
                    />
                    <span className="text-sm font-semibold text-muted">
                      de <Money value={d.amount} currency={d.currency} />
                    </span>
                  </div>
                  <ProgressBar
                    className="mt-3"
                    label={isReceivable ? `Cobrado a ${d.person}` : `Abonado a ${d.person}`}
                    value={pct}
                    color={settled ? 'var(--positive)' : overdue ? 'var(--danger)' : undefined}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-bold">
                    <span className="text-text">
                      {Math.round(pct)}% {isReceivable ? 'cobrado' : 'abonado'}
                    </span>
                    {d.payments.length > 0 && (
                      <span className="text-muted">
                        {d.payments.length} pago{d.payments.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-auto space-y-4">
                  {dueLabel && (
                    <div
                      className={cn(
                        'flex items-center gap-2 text-xs font-bold',
                        overdue
                          ? 'text-danger'
                          : !settled && diff !== null && diff <= 7
                            ? 'text-amber'
                            : 'text-muted',
                      )}
                    >
                      <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <time dateTime={d.dueDate}>{dueLabel}</time>
                    </div>
                  )}

                  {lastPayment && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-t border-border pt-4 text-xs font-semibold text-muted">
                      <span>
                        Último pago ·{' '}
                        <time dateTime={lastPayment.date}>{formatDateShort(lastPayment.date)}</time>
                      </span>
                      <Money
                        value={lastPayment.amount}
                        currency={d.currency}
                        className="text-sm font-extrabold text-text tabular-nums"
                      />
                    </div>
                  )}

                  {!settled && (
                    <Button variant="soft" className="w-full" onClick={() => openPayment(d)}>
                      <Plus aria-hidden="true" className="h-4 w-4" />
                      {isReceivable ? 'Registrar cobro' : 'Registrar abono'}
                    </Button>
                  )}
                </div>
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

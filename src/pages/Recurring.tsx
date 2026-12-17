import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Info,
  Pencil,
  Plus,
  Repeat,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Money } from '../components/Money';
import { RecurringLogo } from '../components/RecurringLogo';
import { RecurringModal } from '../components/RecurringModal';
import { Button } from '../components/ui/Button';
import { Toggle } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { FREQUENCY_LABEL } from '../lib/constants';
import { daysUntil, formatDateShort, toBase } from '../lib/finance';
import { cn, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Recurring } from '../types';

function monthlyEquivalent(frequency: Recurring['frequency']): number {
  switch (frequency) {
    case 'daily':
      return 30;
    case 'weekly':
      return 4.333;
    case 'biweekly':
      return 2;
    case 'monthly':
      return 1;
    case 'yearly':
      return 1 / 12;
  }
}

export default function RecurringPage() {
  const { state, postRecurring, setRecurringActive, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Recurring | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const list = useMemo(() => {
    return state0.recurring.slice().sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.nextDate < b.nextDate ? -1 : a.nextDate > b.nextDate ? 1 : 0;
    });
  }, [state0.recurring]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let activeCount = 0;
    let autoCount = 0;
    for (const r of state0.recurring) {
      if (!r.active) continue;
      activeCount++;
      if (r.autoPost) autoCount++;
      const monthly = toBase(r.amount * monthlyEquivalent(r.frequency), r.currency, state0);
      if (r.type === 'income') income += monthly;
      else expense += monthly;
    }
    return {
      income: roundTo(income),
      expense: roundTo(expense),
      net: roundTo(income - expense),
      activeCount,
      autoCount,
    };
  }, [state0]);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (r: Recurring) => {
    setEditing(r);
    setModalOpen(true);
  };

  const metrics = [
    {
      label: 'Ingresos',
      amount: summary.income,
      icon: ArrowDownLeft,
      tone: 'bg-positive-soft text-positive',
    },
    {
      label: 'Egresos',
      amount: summary.expense,
      icon: ArrowUpRight,
      tone: 'bg-danger-soft text-danger',
    },
    {
      label: 'Balance',
      amount: summary.net,
      icon: Wallet,
      tone: 'bg-primary-soft text-primary',
      signed: true,
    },
  ];

  return (
    <div className="@container animate-fade-up space-y-5">
      <section
        data-tour="tour-recurring-summary"
        aria-labelledby="recurring-summary"
        className="card"
      >
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5 @xl:flex-row @xl:items-center @xl:justify-between">
          <div>
            <h2 id="recurring-summary" className="text-lg font-extrabold tracking-tight text-text">
              Estimación mensual en {base}
            </h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              {summary.activeCount}{' '}
              {summary.activeCount === 1 ? 'recurrente activo' : 'recurrentes activos'} ·{' '}
              {summary.autoCount} {summary.autoCount === 1 ? 'automático' : 'automáticos'}
            </p>
          </div>
          <Button size="lg" onClick={openNew}>
            <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} />
            Nuevo recurrente
          </Button>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border py-4 sm:py-5">
          {metrics.map(({ label, amount, icon: Icon, tone, signed }) => (
            <div
              key={label}
              className="min-w-0 px-2 text-center @lg:px-4 @3xl:relative @3xl:px-5 @3xl:pl-20 @3xl:text-left"
            >
              <dt className="flex flex-col items-center gap-2 text-xs font-bold text-muted @lg:text-sm @3xl:items-start">
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-xl @3xl:absolute @3xl:top-1/2 @3xl:left-5 @3xl:h-11 @3xl:w-11 @3xl:-translate-y-1/2',
                    tone,
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4 @3xl:h-5 @3xl:w-5" />
                </span>
                {label}
              </dt>
              <dd className="mt-1 text-sm leading-tight font-extrabold tracking-tight wrap-anywhere text-text tabular-nums @lg:text-xl @5xl:text-2xl">
                <Money
                  value={amount}
                  currency={base}
                  signed={signed}
                  compact={Math.abs(amount) >= 1000}
                  className="@lg:hidden"
                />
                <Money
                  value={amount}
                  currency={base}
                  signed={signed}
                  className="hidden @lg:inline"
                />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Repeat aria-hidden="true" className="h-6 w-6" />}
            title="Sin movimientos recurrentes"
            description="Programa tu sueldo, el alquiler o cualquier movimiento que se repita. Tú eliges si Marea lo registra automáticamente o te avisa."
            action={
              <Button onClick={openNew}>
                <Plus aria-hidden="true" className="h-4 w-4" /> Crear recurrente
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {list.map((r) => {
            const cat = state0.categories.find((c) => c.id === r.categoryId);
            const acc = state0.accounts.find((a) => a.id === r.accountId);
            const diff = daysUntil(r.nextDate);
            const due = r.active && diff <= 0;
            const isIncome = r.type === 'income';
            const titleId = `recurring-${r.id}`;
            return (
              <article
                key={r.id}
                aria-labelledby={titleId}
                className="card flex min-w-0 flex-col gap-5 p-4 wrap-anywhere sm:p-5"
              >
                <div className="flex items-center gap-3">
                  <RecurringLogo
                    domain={r.domain}
                    fallbackEmoji={cat?.emoji ?? (isIncome ? 'banknote' : 'repeat')}
                    fallbackColor={cat?.color ?? 'var(--primary-soft)'}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <h2
                      id={titleId}
                      className="text-base leading-tight font-extrabold tracking-tight text-text"
                    >
                      {r.name}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      {cat?.name ?? 'Sin categoría'} · {acc?.name ?? 'Cuenta'}
                    </p>
                  </div>
                  <Toggle
                    checked={r.active}
                    onChange={(v) => {
                      setRecurringActive(r.id, v);
                      toast(v ? `"${r.name}" activado.` : `"${r.name}" pausado.`, 'info');
                    }}
                    label={r.active ? `Pausar ${r.name}` : `Activar ${r.name}`}
                    hideText
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <Money
                      value={isIncome ? r.amount : -r.amount}
                      currency={r.currency}
                      signed={isIncome}
                      className="text-2xl leading-tight font-extrabold tracking-tight text-text tabular-nums"
                    />
                    <span
                      className={cn(
                        'rounded-full px-2 py-1 text-xs font-bold',
                        isIncome ? 'bg-positive-soft text-positive' : 'bg-danger-soft text-danger',
                      )}
                    >
                      {isIncome ? 'Ingreso' : 'Egreso'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {FREQUENCY_LABEL[r.frequency]} · {r.autoPost ? 'Automático' : 'Manual'}
                  </p>
                  {r.note && (
                    <p className="mt-2 text-sm leading-relaxed font-medium text-muted">{r.note}</p>
                  )}
                </div>

                <div className="mt-auto space-y-4">
                  <div
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-xl px-3 py-2 text-xs font-bold',
                      !r.active
                        ? 'bg-surface-2 text-muted'
                        : diff < 0
                          ? 'bg-danger-soft text-danger'
                          : diff === 0
                            ? 'bg-amber-soft text-amber'
                            : 'bg-primary-soft text-primary',
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      <CalendarClock aria-hidden="true" className="h-4 w-4 shrink-0" />
                      {!r.active
                        ? 'Pausado'
                        : diff < 0
                          ? `Vencido hace ${-diff} día${diff === -1 ? '' : 's'}`
                          : diff === 0
                            ? 'Vence hoy'
                            : diff === 1
                              ? 'Mañana'
                              : `En ${diff} días`}
                    </span>
                    <time dateTime={r.nextDate}>{formatDateShort(r.nextDate)}</time>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {due && (
                      <Button
                        variant="soft"
                        className="grow"
                        aria-describedby={titleId}
                        onClick={() => postRecurring(r.id)}
                      >
                        Registrar ahora
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      className="grow"
                      aria-describedby={titleId}
                      onClick={() => openEdit(r)}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                      Editar
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-2xl bg-primary-soft px-4 py-3 text-sm leading-relaxed font-medium text-text">
        <Info aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" />
        <p>
          Al abrir Marea se registran los movimientos automáticos pendientes. Para los manuales,
          encontrarás un recordatorio en las notificaciones.
        </p>
      </div>

      <RecurringModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        recurring={editing}
      />
    </div>
  );
}

import { addMonths, isSameMonth, startOfMonth, subMonths } from 'date-fns';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Pencil,
  PiggyBank,
  Plus,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmojiBadge } from '../components/AccountIcon';
import { BudgetModal } from '../components/BudgetModal';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { getBudgetSpent, monthLongLabel, toBase } from '../lib/finance';
import { cn, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Budget } from '../types';

function budgetColor(pct: number) {
  return pct >= 100 ? 'var(--danger)' : pct >= 85 ? 'var(--amber)' : 'var(--primary)';
}

export default function Budgets() {
  const { state } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const rows = useMemo(
    () =>
      state0.budgets
        .flatMap((b) => {
          const cat = state0.categories.find((c) => c.id === b.categoryId);
          if (!cat) return [];
          const spent = getBudgetSpent(b, state0, monthDate);
          const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
          return [{ budget: b, cat, spent, pct }];
        })
        .sort((a, b) => b.pct - a.pct),
    [state0, monthDate],
  );

  const totals = useMemo(() => {
    let limit = 0;
    let spent = 0;
    for (const r of rows) {
      limit += toBase(r.budget.limit, r.budget.currency, state0);
      spent += toBase(r.spent, r.budget.currency, state0);
    }
    return {
      limit,
      spent,
      remaining: roundTo(limit - spent),
      pct: limit > 0 ? (spent / limit) * 100 : 0,
    };
  }, [rows, state0]);

  const isCurrent = isSameMonth(monthDate, new Date());

  const expenseCats = state0.categories.filter((c) => c.type === 'expense');
  const canAdd = state0.budgets.length < expenseCats.length;

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (b: Budget) => {
    setEditing(b);
    setModalOpen(true);
  };

  const reachedCount = rows.filter((r) => r.pct >= 100).length;
  const summary = [
    {
      label: 'Presupuestado',
      amount: totals.limit,
      icon: PiggyBank,
      tone: 'bg-primary-soft text-primary',
    },
    {
      label: 'Gastado',
      amount: totals.spent,
      icon: ArrowUpRight,
      tone: 'bg-danger-soft text-danger',
    },
    {
      label: totals.remaining < 0 ? 'Excedido' : 'Disponible',
      amount: Math.abs(totals.remaining),
      icon: totals.pct >= 100 ? CircleAlert : Wallet,
      tone: totals.pct >= 100 ? 'bg-danger-soft text-danger' : 'bg-positive-soft text-positive',
    },
  ];

  return (
    <div className="@container animate-fade-up space-y-5">
      <div
        data-tour="tour-budgets-controls"
        className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between"
      >
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMonthDate((d) => subMonths(d, 1))}
            aria-label="Mes anterior"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </Button>
          <h2
            aria-live="polite"
            aria-atomic="true"
            className="min-w-0 flex-1 text-center text-base font-extrabold tracking-tight text-text @sm:min-w-40 @sm:text-lg"
          >
            {monthLongLabel(monthDate)}
          </h2>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMonthDate((d) => addMonths(d, 1))}
            aria-label="Mes siguiente"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </Button>
          <Button
            variant="soft"
            size="sm"
            disabled={isCurrent}
            onClick={() => setMonthDate(startOfMonth(new Date()))}
            aria-label="Hoy, volver al mes actual"
          >
            Hoy
          </Button>
        </div>
        <Button size="lg" onClick={openNew} disabled={!canAdd}>
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} />
          Nuevo presupuesto
        </Button>
      </div>
      {!canAdd && (
        <p className="text-sm font-medium text-muted">
          Todas las categorías de egreso ya tienen presupuesto. Puedes editar un límite o crear una
          categoría nueva.
        </p>
      )}

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<PiggyBank aria-hidden="true" className="h-6 w-6" />}
            title="Aún no tienes presupuestos"
            description="Fija un límite mensual para cada categoría de egreso. Te avisaremos cuando uses el 85 %."
            action={
              canAdd ? (
                <Button onClick={openNew}>
                  <Plus aria-hidden="true" className="h-4 w-4" /> Crear presupuesto
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div data-tour="tour-budgets-summary" className="card py-4 @lg:py-5">
            <dl
              aria-label="Resumen de presupuestos"
              className="grid grid-cols-2 gap-y-4 @lg:grid-cols-3"
            >
              {summary.map(({ label, amount, icon: Icon, tone }) => (
                <div
                  key={label}
                  className="relative min-w-0 border-border px-2 text-center wrap-anywhere first:col-span-2 first:border-b first:pb-4 last:border-l @lg:border-l @lg:px-4 @lg:first:col-span-1 @lg:first:border-b-0 @lg:first:border-l-0 @lg:first:pb-0 @3xl:px-5 @3xl:pl-20 @3xl:text-left"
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
                    <Money value={amount} currency={base} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 px-4 @lg:px-5">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm font-bold text-muted">
                <span className="tabular-nums">
                  {Math.round(totals.pct)}% del presupuesto usado
                </span>
                {reachedCount > 0 && (
                  <span className="text-danger">
                    {reachedCount} {reachedCount === 1 ? 'límite alcanzado' : 'límites alcanzados'}
                  </span>
                )}
              </div>
              <ProgressBar
                label="Presupuesto mensual usado"
                value={totals.pct}
                color={budgetColor(totals.pct)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {rows.map(({ budget, cat, spent, pct }) => {
              const remaining = roundTo(budget.limit - spent);
              return (
                <article
                  key={budget.id}
                  aria-labelledby={`budget-${budget.id}`}
                  className="card flex min-w-0 flex-col gap-5 p-4 wrap-anywhere sm:p-5"
                >
                  <div className="flex items-center gap-3">
                    <EmojiBadge emoji={cat.emoji} color={cat.color} size="lg" />
                    <div className="min-w-0 flex-1">
                      <h2
                        id={`budget-${budget.id}`}
                        className="text-base leading-tight font-extrabold tracking-tight text-text"
                      >
                        {cat.name}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-muted">
                        Límite mensual · {budget.currency}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(budget)}
                      aria-label={`Editar presupuesto de ${cat.name}`}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="mt-auto tabular-nums">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <Money
                        value={spent}
                        currency={budget.currency}
                        className="text-2xl leading-tight font-extrabold tracking-tight text-text"
                      />
                      <span className="text-sm font-semibold text-muted">
                        de <Money value={budget.limit} currency={budget.currency} />
                      </span>
                    </div>
                    <ProgressBar
                      className="mt-3"
                      label={`Presupuesto usado en ${cat.name}`}
                      value={pct}
                      color={budgetColor(pct)}
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-bold">
                      <span
                        className={cn(
                          'rounded-full px-2 py-1',
                          pct >= 100
                            ? 'bg-danger-soft text-danger'
                            : pct >= 85
                              ? 'bg-amber-soft text-amber'
                              : 'bg-primary-soft text-primary',
                        )}
                      >
                        {Math.round(pct)}% usado
                      </span>
                      <span className={pct >= 100 ? 'text-danger' : 'text-muted'}>
                        {remaining === 0 ? (
                          'Límite alcanzado'
                        ) : (
                          <>
                            {remaining < 0 ? 'Excedido por' : 'Quedan'}{' '}
                            <Money value={remaining} currency={budget.currency} abs />
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <BudgetModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        budget={editing}
      />
    </div>
  );
}

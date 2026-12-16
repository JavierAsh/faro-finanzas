import { addMonths, isSameMonth, startOfMonth, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight, Pencil, PiggyBank, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmojiBadge } from '../components/AccountIcon';
import { BudgetModal } from '../components/BudgetModal';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { formatDateMedium, getBudgetSpent, monthLongLabel, toBase, toISO } from '../lib/finance';
import { cn } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Budget } from '../types';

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
        .map((b) => {
          const cat = state0.categories.find((c) => c.id === b.categoryId);
          const spent = getBudgetSpent(b, state0, monthDate);
          const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
          return { budget: b, cat, spent, pct };
        })
        .filter((r) => r.cat)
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
    return { limit, spent, remaining: limit - spent, pct: limit > 0 ? (spent / limit) * 100 : 0 };
  }, [rows, state0]);

  const currentMonth = startOfMonth(new Date());
  const isCurrent = isSameMonth(monthDate, currentMonth);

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

  const totalOver = rows.filter((r) => r.pct >= 100).length;

  return (
    <div className="animate-fade-up space-y-5">
      {/* Selector de mes + resumen */}
      <section className="card p-4 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMonthDate((d) => startOfMonth(subMonths(d, 1)))}
              aria-label="Mes anterior"
              className="focus-ring flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-text"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="min-w-[170px] text-center">
              <div className="text-[17px] leading-tight font-extrabold tracking-tight text-text">
                {monthLongLabel(monthDate)}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-muted">
                {isCurrent ? 'Mes actual' : formatDateMedium(toISO(monthDate))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMonthDate((d) => startOfMonth(addMonths(d, 1)))}
              aria-label="Mes siguiente"
              className="focus-ring flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-text"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {!isCurrent && (
              <button
                type="button"
                onClick={() => setMonthDate(startOfMonth(new Date()))}
                className="cursor-pointer text-[12px] font-extrabold text-primary hover:underline"
              >
                Hoy
              </button>
            )}
          </div>

          <Button
            onClick={openNew}
            disabled={!canAdd}
            title={!canAdd ? 'Todas las categorías de gasto ya tienen presupuesto' : undefined}
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            Nuevo presupuesto
          </Button>
        </div>

        {rows.length > 0 && (
          <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
            <div>
              <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
                Presupuestado
              </div>
              <div className="mt-0.5 text-[22px] font-extrabold tracking-tight text-text">
                <Money value={totals.limit} currency={base} />
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
                Gastado
              </div>
              <div className="mt-0.5 text-[22px] font-extrabold tracking-tight text-text">
                <Money value={totals.spent} currency={base} />
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
                {totals.remaining >= 0 ? 'Disponible' : 'Excedido'}
              </div>
              <div
                className={cn(
                  'mt-0.5 text-[22px] font-extrabold tracking-tight',
                  totals.remaining >= 0 ? 'text-primary' : 'text-danger',
                )}
              >
                <Money value={Math.abs(totals.remaining)} currency={base} />
              </div>
            </div>
            <div className="sm:col-span-3">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-bold">
                <span className="text-muted">
                  {Math.round(totals.pct)}% del presupuesto usado
                  {totalOver > 0 && (
                    <span className="ml-2 text-danger">
                      · {totalOver} categoría{totalOver === 1 ? '' : 's'} excedida
                      {totalOver === 1 ? '' : 's'}
                    </span>
                  )}
                </span>
                <span className="text-faint">{monthLongLabel(monthDate)}</span>
              </div>
              <ProgressBar
                value={totals.pct}
                height={9}
                color={
                  totals.pct >= 100
                    ? 'var(--danger)'
                    : totals.pct >= 80
                      ? 'var(--amber)'
                      : 'var(--primary)'
                }
              />
            </div>
          </div>
        )}
      </section>

      {/* Lista de presupuestos */}
      {rows.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<PiggyBank className="h-6 w-6" />}
            title="Sin presupuestos para mostrar"
            description="Los presupuestos te ayudan a ponerle un techo mensual a cada categoría de gasto. Crea el primero y verás aquí tu progreso mes a mes."
            action={
              canAdd ? (
                <Button onClick={openNew}>
                  <Plus className="h-4 w-4" /> Crear presupuesto
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ budget, cat, spent, pct }) => {
            const over = pct >= 100;
            const warn = pct >= 75 && !over;
            const barColor = over ? 'var(--danger)' : warn ? 'var(--amber)' : 'var(--primary)';
            const remaining = budget.limit - spent;
            return (
              <div
                key={budget.id}
                className="card group relative flex flex-col p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)] sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <EmojiBadge emoji={cat!.emoji} color={cat!.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] leading-tight font-extrabold text-text">
                      {cat!.name}
                    </div>
                    <div className="mt-1 text-[11.5px] font-semibold text-muted">
                      Límite mensual · {budget.currency}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(budget)}
                    aria-label={`Editar presupuesto de ${cat!.name}`}
                    className="focus-ring flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <Money
                    value={spent}
                    currency={budget.currency}
                    className="text-[22px] leading-none font-extrabold tracking-tight text-text"
                  />
                  <span className="text-[12.5px] font-semibold text-muted">
                    de <Money value={budget.limit} currency={budget.currency} />
                  </span>
                </div>

                <div className="mt-3">
                  <ProgressBar value={pct} color={barColor} height={8} />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-[12px] font-bold',
                      over ? 'text-danger' : warn ? 'text-amber' : 'text-muted',
                    )}
                  >
                    {over ? (
                      <>
                        Excedido por{' '}
                        <Money value={Math.abs(remaining)} currency={budget.currency} />
                      </>
                    ) : (
                      <>
                        Quedan <Money value={remaining} currency={budget.currency} />
                      </>
                    )}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11.5px] font-extrabold',
                      over
                        ? 'bg-danger-soft text-danger'
                        : warn
                          ? 'bg-amber-soft text-amber'
                          : 'bg-primary-soft text-primary',
                    )}
                  >
                    {Math.round(pct)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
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

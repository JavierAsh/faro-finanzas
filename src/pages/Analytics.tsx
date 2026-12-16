import { addMonths, differenceInCalendarDays, startOfMonth } from 'date-fns';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Lightbulb,
  PieChart as PieChartIcon,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CashflowChart, CategoryDonut, NetWorthChart } from '../components/charts';
import { useShell } from '../components/layout/AppShell';
import { Money } from '../components/Money';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';
import {
  type CashflowPoint,
  type CategorySlice,
  categoryBreakdown,
  describeTransaction,
  formatDateShort,
  getPeriodInfo,
  incomeExpenseBetween,
  monthBounds,
  monthShortLabel,
  netWorthSeries,
  PERIOD_OPTIONS,
  type PeriodPreset,
  toBase,
} from '../lib/finance';
import { cn, formatMoney } from '../lib/utils';
import { useApp } from '../store/AppProvider';

function combineSlices(slices: CategorySlice[], max = 6): CategorySlice[] {
  if (slices.length <= max) return slices;
  const top = slices.slice(0, max - 1);
  const rest = slices.slice(max - 1);
  return [
    ...top,
    {
      category: {
        id: 'others-group',
        name: 'Otras categorías',
        type: 'expense',
        emoji: '📦',
        color: '#94A3B8',
      },
      amount: rest.reduce((s, x) => s + x.amount, 0),
      pct: rest.reduce((s, x) => s + x.pct, 0),
    },
  ];
}

function DeltaBadge({ value, upIsGood }: { value: number | null; upIsGood: boolean }) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-[11px] font-semibold text-faint">Sin comparación</span>;
  }
  const up = value >= 0;
  const good = up === upIsGood;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-extrabold',
        good ? 'bg-primary-soft text-primary' : 'bg-danger-soft text-danger',
      )}
    >
      <Icon className="h-3 w-3" />
      {value > 0 ? '+' : ''}
      {Math.abs(value) >= 100 ? Math.round(value) : value.toFixed(1)}%
    </span>
  );
}

export default function Analytics() {
  const { state } = useApp();
  const { openTransaction } = useShell();
  const [preset, setPreset] = useState<PeriodPreset>('month');

  const state0 = state!;
  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;
  const now = useMemo(() => new Date(), []);

  const period = useMemo(() => getPeriodInfo(preset, now), [preset, now]);

  const current = useMemo(
    () => incomeExpenseBetween(state0, period.from, period.to),
    [state0, period],
  );
  const previous = useMemo(
    () => incomeExpenseBetween(state0, period.prevFrom, period.prevTo),
    [state0, period],
  );

  const effectiveEnd = period.toDate < now ? period.toDate : now;
  const daysElapsed = Math.max(1, differenceInCalendarDays(effectiveEnd, period.fromDate) + 1);
  const avgDaily = current.expense / daysElapsed;

  const periodTransactions = useMemo(
    () => state0.transactions.filter((t) => t.date >= period.from && t.date <= period.to),
    [state0.transactions, period],
  );

  const incomeChange =
    previous.income > 0 ? ((current.income - previous.income) / previous.income) * 100 : null;
  const expenseChange =
    previous.expense > 0 ? ((current.expense - previous.expense) / previous.expense) * 100 : null;
  const savingsRate = current.income > 0 ? (current.net / current.income) * 100 : null;

  const flowSeries = useMemo<CashflowPoint[]>(() => {
    if (period.monthCount === 1) {
      const lastDay = effectiveEnd.getDate();
      const weekCount = Math.max(1, Math.ceil(lastDay / 7));
      const weeks: CashflowPoint[] = Array.from({ length: weekCount }, (_, i) => ({
        key: `w${i + 1}`,
        label: `Sem ${i + 1}`,
        income: 0,
        expense: 0,
      }));
      for (const t of state0.transactions) {
        if (t.date < period.from || t.date > period.to) continue;
        if (t.type === 'transfer') continue;
        const day = Number(t.date.slice(8, 10));
        const idx = Math.min(weekCount - 1, Math.floor((day - 1) / 7));
        const value = toBase(t.amount, t.currency, state0);
        if (t.type === 'income') weeks[idx].income += value;
        else if (t.type === 'expense') weeks[idx].expense += value;
      }
      return weeks.map((w) => ({
        ...w,
        income: Math.round(w.income * 100) / 100,
        expense: Math.round(w.expense * 100) / 100,
      }));
    }
    const months: CashflowPoint[] = [];
    let cursor = startOfMonth(period.fromDate);
    const endMonth = startOfMonth(effectiveEnd);
    let guard = 0;
    while (cursor <= endMonth && guard < 24) {
      const { from, to } = monthBounds(cursor);
      const fromClamped = from < period.from ? period.from : from;
      const toClamped = to > period.to ? period.to : to;
      const { income, expense } = incomeExpenseBetween(state0, fromClamped, toClamped);
      months.push({
        key: cursor.toISOString().slice(0, 7),
        label: monthShortLabel(cursor),
        income,
        expense,
      });
      cursor = addMonths(cursor, 1);
      guard++;
    }
    return months;
  }, [state0, period, effectiveEnd]);

  const breakdown = useMemo(
    () => categoryBreakdown(state0, period.from, period.to, 'expense'),
    [state0, period],
  );
  const donutSlices = useMemo(() => combineSlices(breakdown, 6), [breakdown]);

  const nwCount = Math.max(6, Math.min(12, period.monthCount));
  const netWorthData = useMemo(() => netWorthSeries(state0, nwCount, now), [state0, nwCount, now]);

  const topExpenses = useMemo(
    () =>
      periodTransactions
        .filter((t) => t.type === 'expense')
        .map((t) => ({ t, baseAmount: toBase(t.amount, t.currency, state0) }))
        .sort((a, b) => b.baseAmount - a.baseAmount)
        .slice(0, 5),
    [periodTransactions, state0],
  );

  const insights = useMemo(() => {
    const items: { emoji: string; text: string; tone: 'good' | 'warn' | 'info' }[] = [];
    if (expenseChange !== null && Math.abs(expenseChange) >= 1) {
      const up = expenseChange > 0;
      items.push({
        emoji: up ? '📈' : '📉',
        tone: up ? 'warn' : 'good',
        text: `Tus gastos ${up ? 'subieron' : 'bajaron'} ${Math.abs(expenseChange).toFixed(0)}% respecto al período anterior.`,
      });
    }
    if (breakdown.length > 0) {
      const top = breakdown[0];
      items.push({
        emoji: top.category.emoji,
        tone: 'info',
        text: `${top.category.name} es tu mayor gasto del período: ${top.pct.toFixed(0)}% del total (${formatMoney(top.amount, base, currencies)}).`,
      });
    }
    if (savingsRate !== null) {
      if (savingsRate >= 0) {
        items.push({
          emoji: '🐷',
          tone: savingsRate >= 20 ? 'good' : 'info',
          text: `Estás ahorrando ${savingsRate.toFixed(0)}% de tus ingresos en este período (${formatMoney(current.net, base, currencies)}).`,
        });
      } else {
        items.push({
          emoji: '⚠️',
          tone: 'warn',
          text: `Gastaste ${formatMoney(Math.abs(current.net), base, currencies)} más de lo que ingresaste en este período.`,
        });
      }
    }
    if (topExpenses.length > 0) {
      const first = topExpenses[0];
      items.push({
        emoji: '🧾',
        tone: 'info',
        text: `Tu mayor gasto individual fue en "${describeTransaction(first.t, state0).title}" por ${formatMoney(first.baseAmount, base, currencies)} (${formatDateShort(first.t.date)}).`,
      });
    }
    return items;
  }, [expenseChange, breakdown, savingsRate, current, topExpenses, base, currencies, state0]);

  if (!state) return null;

  return (
    <div className="animate-fade-up space-y-5">
      {/* Selector de período */}
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5">
        {PERIOD_OPTIONS.map((opt) => {
          const active = opt.value === preset;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPreset(opt.value)}
              aria-pressed={active}
              className={cn(
                'focus-ring h-9 shrink-0 cursor-pointer rounded-full border px-3.5 text-[12.5px] font-bold transition-all',
                active
                  ? 'border-primary bg-primary text-primary-fg shadow-[0_6px_16px_-8px_var(--primary)]'
                  : 'border-border bg-surface text-muted hover:bg-surface-2 hover:text-text',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="card p-4 sm:p-5">
          <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Ingresos</div>
          <div className="mt-1.5 truncate text-[22px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[26px]">
            <Money value={current.income} currency={base} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <DeltaBadge value={incomeChange} upIsGood />
            <span className="text-[11px] font-semibold text-faint">vs. anterior</span>
          </div>
        </div>
        <div className="card p-4 sm:p-5">
          <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Gastos</div>
          <div className="mt-1.5 truncate text-[22px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[26px]">
            <Money value={current.expense} currency={base} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <DeltaBadge value={expenseChange} upIsGood={false} />
            <span className="text-[11px] font-semibold text-faint">vs. anterior</span>
          </div>
        </div>
        <div className="card p-4 sm:p-5">
          <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Balance</div>
          <div
            className={cn(
              'mt-1.5 truncate text-[22px] leading-none font-extrabold tracking-[-0.03em] sm:text-[26px]',
              current.net >= 0 ? 'text-primary' : 'text-danger',
            )}
          >
            <Money value={current.net} currency={base} signed />
          </div>
          <div className="mt-3 text-[11.5px] font-semibold text-muted">
            {savingsRate !== null ? (
              <>
                Tasa de ahorro:{' '}
                <span className="font-extrabold text-text">{savingsRate.toFixed(0)}%</span>
              </>
            ) : (
              'Sin ingresos en el período'
            )}
          </div>
        </div>
        <div className="card p-4 sm:p-5">
          <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
            Gasto promedio diario
          </div>
          <div className="mt-1.5 truncate text-[22px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[26px]">
            <Money value={avgDaily} currency={base} />
          </div>
          <div className="mt-3 text-[11.5px] font-semibold text-muted">
            {daysElapsed} día{daysElapsed === 1 ? '' : 's'} · {period.label.toLowerCase()}
          </div>
        </div>
      </div>

      {periodTransactions.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<BarChart3 className="h-6 w-6" />}
            title="Sin movimientos en este período"
            description={`No hay movimientos registrados entre el ${formatDateShort(period.from)} y el ${formatDateShort(period.to)}. Prueba con otro período o registra un movimiento.`}
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Button variant="secondary" onClick={() => setPreset('year')}>
                  Ver este año
                </Button>
                <Button onClick={() => openTransaction()}>Nuevo movimiento</Button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {/* Flujo + categorías */}
          <div className="grid gap-5 xl:grid-cols-5">
            <section className="card p-4 sm:p-5 xl:col-span-3">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                    {period.monthCount === 1
                      ? 'Ingresos vs. gastos por semana'
                      : 'Ingresos vs. gastos por mes'}
                  </h3>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">
                    {period.label} · {formatDateShort(period.from)} – {formatDateShort(period.to)} ·{' '}
                    {base}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] font-bold text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Ingresos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber" /> Gastos
                  </span>
                </div>
              </div>
              <CashflowChart data={flowSeries} currency={base} currencies={currencies} />
            </section>

            <section className="card p-4 sm:p-5 xl:col-span-2">
              <div className="mb-1">
                <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                  Gastos por categoría
                </h3>
                <p className="mt-0.5 text-[12px] font-medium text-muted">
                  {breakdown.length} categoría{breakdown.length === 1 ? '' : 's'} con gastos
                </p>
              </div>
              {breakdown.length > 0 ? (
                <>
                  <CategoryDonut
                    data={donutSlices}
                    total={current.expense}
                    currency={base}
                    currencies={currencies}
                  />
                  <div className="mt-2 space-y-1.5">
                    {donutSlices.map((s) => (
                      <div key={s.category.id} className="flex items-center gap-2 text-[12.5px]">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: s.category.color }}
                        />
                        <span className="min-w-0 flex-1 truncate font-bold text-text">
                          {s.category.emoji} {s.category.name}
                        </span>
                        <span className="w-9 shrink-0 text-right font-semibold text-muted">
                          {s.pct.toFixed(0)}%
                        </span>
                        <Money
                          value={s.amount}
                          currency={base}
                          className="shrink-0 text-right font-extrabold whitespace-nowrap text-text tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={<PieChartIcon className="h-6 w-6" />}
                  title="Sin gastos"
                  description="En este período solo hay ingresos o transferencias."
                  className="py-10"
                />
              )}
            </section>
          </div>

          {/* Patrimonio + top gastos */}
          <div className="grid gap-5 xl:grid-cols-5">
            <section className="card p-4 sm:p-5 xl:col-span-3">
              <div className="mb-1">
                <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                  Evolución de tu patrimonio
                </h3>
                <p className="mt-0.5 text-[12px] font-medium text-muted">
                  Últimos {nwCount} meses, calculado con tus saldos y movimientos
                </p>
              </div>
              <NetWorthChart data={netWorthData} currency={base} currencies={currencies} />
            </section>

            <section className="card p-4 sm:p-5 xl:col-span-2">
              <div className="mb-2">
                <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                  Mayores gastos del período
                </h3>
                <p className="mt-0.5 text-[12px] font-medium text-muted">
                  Toca uno para ver o editar el detalle
                </p>
              </div>
              {topExpenses.length > 0 ? (
                <div className="-mx-1 divide-y divide-border/60">
                  {topExpenses.map(({ t }) => (
                    <TransactionRow key={t.id} tx={t} showDate onClick={() => openTransaction(t)} />
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-[12.5px] font-semibold text-muted">
                  No hay gastos registrados en este período.
                </p>
              )}
            </section>
          </div>

          {/* Insights */}
          {insights.length > 0 && (
            <section className="card p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-soft text-amber">
                  <Lightbulb className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[15px] leading-tight font-extrabold tracking-tight text-text">
                    Lo que dicen tus números
                  </h3>
                  <p className="text-[11.5px] font-semibold text-muted">
                    Resumen automático de {period.label.toLowerCase()}
                  </p>
                </div>
              </div>
              <div className="grid gap-2.5 md:grid-cols-2">
                {insights.map((ins) => (
                  <div
                    key={ins.text}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl border px-3.5 py-3 text-[13px] leading-relaxed font-semibold',
                      ins.tone === 'good' && 'border-primary/20 bg-primary-soft/60 text-text',
                      ins.tone === 'warn' && 'border-amber/25 bg-amber-soft/70 text-text',
                      ins.tone === 'info' && 'border-border bg-surface-2 text-text',
                    )}
                  >
                    <span className="text-lg leading-none">{ins.emoji}</span>
                    <span>{ins.text}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {periodTransactions.length === 0 && (
        <section className="card p-4 sm:p-5">
          <div className="mb-1">
            <h3 className="text-[15px] font-extrabold tracking-tight text-text">
              Evolución de tu patrimonio
            </h3>
            <p className="mt-0.5 text-[12px] font-medium text-muted">
              Últimos {nwCount} meses, calculado con tus saldos y movimientos
            </p>
          </div>
          <NetWorthChart data={netWorthData} currency={base} currencies={currencies} />
        </section>
      )}

      <p className="flex items-center justify-center gap-1.5 pb-1 text-center text-[11.5px] font-medium text-faint">
        <Sparkles className="h-3.5 w-3.5" />
        Los valores en otras monedas se convierten a {base} con las tasas de cambio actuales.
      </p>
    </div>
  );
}

import { addMonths, differenceInCalendarDays, startOfMonth } from 'date-fns';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Lightbulb,
  PieChart as PieChartIcon,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { CategoryIcon } from '../components/AccountIcon';
import {
  CashflowChart,
  CategoryDonut,
  NetWorthChart,
  VesRateLineChart,
} from '../components/charts';
import { useShell } from '../components/layout/AppShell';
import { Money } from '../components/Money';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';
import { Select } from '../components/ui/Select';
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
  txFee,
  vesEvolutionSeries,
} from '../lib/finance';
import { cn, formatPercent } from '../lib/utils';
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
        emoji: 'package',
        color: 'var(--faint)',
      },
      amount: rest.reduce((s, x) => s + x.amount, 0),
      pct: rest.reduce((s, x) => s + x.pct, 0),
    },
  ];
}

function DeltaBadge({ value, upIsGood }: { value: number | null; upIsGood: boolean }) {
  if (value === null || !Number.isFinite(value)) {
    return <span>Sin comparación</span>;
  }
  if (value === 0) return <span>Sin cambios</span>;
  const up = value >= 0;
  const good = up === upIsGood;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <>
      <span
        className={cn(
          'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold tabular-nums',
          good ? 'bg-positive-soft text-positive' : 'bg-danger-soft text-danger',
        )}
      >
        <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />
        {up ? '+' : ''}
        {formatPercent(value, Math.abs(value) >= 100 ? 0 : 1)}
      </span>
      <span>vs. anterior</span>
    </>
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
        const fee = txFee(t);
        const day = Number(t.date.slice(8, 10));
        const idx = Math.min(weekCount - 1, Math.floor((day - 1) / 7));
        if (t.type === 'income') {
          weeks[idx].income += toBase(t.amount, t.currency, state0);
        } else if (t.type === 'expense') {
          weeks[idx].expense += toBase(t.amount + fee, t.currency, state0);
        } else if (t.type === 'transfer' && fee > 0) {
          weeks[idx].expense += toBase(fee, t.currency, state0);
        }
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

  const rateCompareOptions = useMemo(
    () => currencies.filter((c) => c.enabled && c.code !== 'VES'),
    [currencies],
  );
  const [vesCompareCode, setVesCompareCode] = useState(() =>
    rateCompareOptions.some((c) => c.code === 'USD')
      ? 'USD'
      : (rateCompareOptions[0]?.code ?? 'USD'),
  );
  const safeVesCompare = rateCompareOptions.some((c) => c.code === vesCompareCode)
    ? vesCompareCode
    : (rateCompareOptions[0]?.code ?? 'USD');
  const hasVesAccounts = useMemo(
    () => state0.accounts.some((a) => !a.archived && a.currency === 'VES'),
    [state0.accounts],
  );
  const vesSeries = useMemo(
    () => vesEvolutionSeries(state0, safeVesCompare, period.from, period.to, now),
    [state0, safeVesCompare, period, now],
  );

  const topExpenses = useMemo(
    () =>
      periodTransactions
        .filter((t) => t.type === 'expense')
        .map((t) => ({ t, baseAmount: toBase(t.amount + txFee(t), t.currency, state0) }))
        .sort((a, b) => b.baseAmount - a.baseAmount)
        .slice(0, 5),
    [periodTransactions, state0],
  );

  const insights = useMemo(() => {
    const items: { id: string; emoji: string; text: ReactNode; tone: 'good' | 'warn' | 'info' }[] =
      [];
    if (expenseChange !== null && Math.abs(expenseChange) >= 1) {
      const up = expenseChange > 0;
      items.push({
        id: 'expenses',
        emoji: up ? 'trending-up' : 'trending-down',
        tone: up ? 'warn' : 'good',
        text: `Tus egresos ${up ? 'subieron' : 'bajaron'} un ${formatPercent(Math.abs(expenseChange))} respecto al período anterior.`,
      });
    }
    if (breakdown.length > 0) {
      const top = breakdown[0];
      items.push({
        id: 'category',
        emoji: top.category.emoji,
        tone: 'info',
        text: (
          <>
            <strong>{top.category.name}</strong> fue tu mayor categoría de egreso con un{' '}
            {formatPercent(top.pct)} del total (<Money value={top.amount} currency={base} />
            ).
          </>
        ),
      });
    }
    if (savingsRate !== null) {
      if (savingsRate >= 0) {
        items.push({
          id: 'savings',
          emoji: 'piggy-bank',
          tone: savingsRate >= 20 ? 'good' : 'info',
          text: (
            <>
              Ahorraste el <strong>{formatPercent(savingsRate)}</strong> de tus ingresos en este
              período (<Money value={current.net} currency={base} />
              ).
            </>
          ),
        });
      } else {
        items.push({
          id: 'deficit',
          emoji: 'alert-triangle',
          tone: 'warn',
          text: (
            <>
              Gastaste <Money value={Math.abs(current.net)} currency={base} className="font-bold" />{' '}
              más de lo que ingresaste en este período.
            </>
          ),
        });
      }
    }
    if (topExpenses.length > 0) {
      const first = topExpenses[0];
      items.push({
        id: 'largest',
        emoji: 'receipt',
        tone: 'info',
        text: (
          <>
            Tu mayor egreso individual fue en{' '}
            <strong>«{describeTransaction(first.t, state0).title}»</strong> por{' '}
            <Money value={first.baseAmount} currency={base} /> el {formatDateShort(first.t.date)}.
          </>
        ),
      });
    }
    return items;
  }, [expenseChange, breakdown, savingsRate, current.net, topExpenses, base, state0]);

  if (!state) return null;

  const hasTransactions = periodTransactions.length > 0;
  const metrics = [
    {
      label: 'Ingresos',
      icon: TrendingUp,
      tone: 'bg-positive-soft text-positive',
      value: current.income,
      detail: <DeltaBadge value={incomeChange} upIsGood />,
    },
    {
      label: 'Egresos',
      icon: TrendingDown,
      tone: 'bg-danger-soft text-danger',
      value: current.expense,
      detail: <DeltaBadge value={expenseChange} upIsGood={false} />,
    },
    {
      label: 'Balance',
      icon: Wallet,
      tone: 'bg-primary-soft text-primary',
      value: current.net,
      signed: true,
      detail:
        savingsRate !== null ? (
          <span>
            Tasa de ahorro <strong className="text-text">{formatPercent(savingsRate)}</strong>
          </span>
        ) : (
          'Sin ingresos en el período'
        ),
    },
    {
      label: 'Egreso promedio diario',
      icon: CalendarDays,
      tone: 'bg-surface-2 text-muted',
      value: avgDaily,
      detail: `${daysElapsed} día${daysElapsed === 1 ? '' : 's'} · ${period.label.toLowerCase()}`,
    },
  ];

  return (
    <div className="@container animate-fade-up space-y-5">
      {/* Selector de período */}
      <fieldset
        data-tour="tour-analytics-periods"
        className="grid min-w-0 grid-cols-2 gap-1 rounded-2xl border border-border bg-surface p-1 @md:grid-cols-3 @3xl:flex @3xl:w-fit"
      >
        <legend className="sr-only">Período</legend>
        {PERIOD_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            size="sm"
            variant={opt.value === preset ? 'primary' : 'ghost'}
            onClick={() => setPreset(opt.value)}
            aria-pressed={opt.value === preset}
          >
            {opt.label}
          </Button>
        ))}
      </fieldset>

      {/* Resumen del período */}
      <div
        data-tour="tour-analytics-kpis"
        className="grid grid-cols-1 gap-3 @md:grid-cols-2 @md:gap-4 @4xl:grid-cols-4"
      >
        {metrics.map(({ label, icon: Icon, tone, value, signed, detail }) => (
          <div
            key={label}
            className="card flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 p-4 @md:flex-col @md:items-start @md:gap-3 @md:p-5"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-muted">
              <span
                className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', tone)}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              {label}
            </div>
            <Money
              value={value}
              currency={base}
              signed={signed}
              className={cn(
                'min-w-0 text-xl leading-tight font-extrabold tracking-tight wrap-anywhere tabular-nums @xl:text-2xl @4xl:text-xl @5xl:text-2xl',
                signed ? 'text-primary' : 'text-text',
              )}
            />
            <div className="flex min-h-5 w-full flex-wrap items-center gap-1.5 text-xs font-semibold wrap-anywhere text-muted">
              {detail}
            </div>
          </div>
        ))}
      </div>

      {!hasTransactions ? (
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
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
          <section className="card flex flex-col gap-6 p-4 sm:p-5 xl:col-span-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-text">
                  {period.monthCount === 1
                    ? 'Ingresos vs. egresos por semana'
                    : 'Ingresos vs. egresos por mes'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-muted">
                  {period.label} · {formatDateShort(period.from)} – {formatDateShort(period.to)} ·{' '}
                  {base}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Ingresos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-outflow" /> Egresos
                </span>
              </div>
            </div>
            <div className="flex flex-1 items-center">
              <CashflowChart data={flowSeries} currency={base} />
            </div>
          </section>

          <section className="card p-4 sm:p-5 xl:col-span-2">
            <div className="mb-1">
              <h2 className="text-base font-extrabold tracking-tight text-text">
                Egresos por categoría
              </h2>
              <p className="mt-0.5 text-xs font-medium text-muted">
                {breakdown.length} categoría{breakdown.length === 1 ? '' : 's'} con egresos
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
                <div className="space-y-2">
                  {donutSlices.map((s) => (
                    <div key={s.category.id} className="flex items-center gap-2 text-[12.5px]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: s.category.color }}
                      />
                      <span className="flex min-w-0 flex-1 items-center gap-1.5 font-bold text-text">
                        <CategoryIcon icon={s.category.emoji} className="size-3.5 text-muted" />
                        <span className="truncate">{s.category.name}</span>
                      </span>
                      <span className="w-9 shrink-0 text-right font-semibold text-muted tabular-nums">
                        {formatPercent(s.pct)}
                      </span>
                      <Money
                        value={s.amount}
                        currency={base}
                        className="max-w-1/2 text-right font-extrabold wrap-anywhere text-text tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                icon={<PieChartIcon className="h-6 w-6" />}
                title="Sin egresos"
                description="En este período solo hay ingresos o transferencias."
                className="py-10"
              />
            )}
          </section>
        </div>
      )}

      {/* Comparativa diaria de bolívares según la tasa elegida */}
      <section data-tour="tour-analytics-ves" className="card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-text">
              Evolución de tus bolívares vs. tasa
            </h2>
            <p className="mt-0.5 text-xs font-medium text-muted">
              Compara cómo cambia tu dinero en Bs. frente a su valor en {safeVesCompare} a lo largo
              de los días.
            </p>
          </div>
          {rateCompareOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 text-xs font-bold text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Valor en {safeVesCompare}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber" /> Saldo en Bs.
                </span>
              </div>
              <div className="w-32">
                <Select
                  aria-label="Tasa de comparación"
                  value={safeVesCompare}
                  onChange={setVesCompareCode}
                  options={rateCompareOptions.map((c) => ({ value: c.code, label: c.code }))}
                />
              </div>
            </div>
          )}
        </div>

        {hasVesAccounts && vesSeries.length > 0 ? (
          <>
            <VesRateLineChart
              data={vesSeries}
              targetCurrency={safeVesCompare}
              currencies={currencies}
            />
            <p className="mt-2 text-[11.5px] font-medium text-faint">
              Toca o pasa el cursor sobre los puntos para ver el saldo en Bs., el equivalente en{' '}
              {safeVesCompare} y la tasa registrada de cada día.
            </p>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-border px-4 py-7 text-center text-xs font-semibold text-muted">
            Agrega o activa una cuenta en bolívares (VES) para comparar su valor diario frente a{' '}
            {safeVesCompare}.
          </div>
        )}
      </section>

      {/* Saldo total + mayores egresos */}
      <div className={cn('grid grid-cols-1 gap-5', hasTransactions && 'xl:grid-cols-5')}>
        <section
          className={cn('card flex flex-col gap-4 p-4 sm:p-5', hasTransactions && 'xl:col-span-3')}
        >
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-text">
              Evolución de tu saldo total
            </h2>
            <p className="mt-0.5 text-xs font-medium text-muted">
              Últimos {nwCount} meses, calculado con tus saldos y movimientos
            </p>
          </div>
          <div className="flex flex-1 items-center">
            <NetWorthChart data={netWorthData} currency={base} currencies={currencies} />
          </div>
        </section>

        {hasTransactions && (
          <section className="card p-4 sm:p-5 xl:col-span-2">
            <div className="mb-2">
              <h2 className="text-base font-extrabold tracking-tight text-text">
                Mayores egresos del período
              </h2>
              <p className="mt-0.5 text-xs font-medium text-muted">
                Selecciona un egreso para ver o editar el detalle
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
                No hay egresos registrados en este período.
              </p>
            )}
          </section>
        )}
      </div>

      {/* Resumen automático */}
      {hasTransactions && insights.length > 0 && (
        <section className="card p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Lightbulb className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base leading-tight font-extrabold tracking-tight text-text">
                Lo que dicen tus números
              </h2>
              <p className="text-xs font-semibold text-muted">
                Resumen automático · {period.label}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className={cn(
                  'flex items-start gap-3 rounded-2xl p-4 text-[13px] leading-relaxed font-medium text-text',
                  ins.tone === 'good' && 'bg-positive-soft',
                  ins.tone === 'warn' && 'bg-amber-soft',
                  ins.tone === 'info' && 'bg-surface-2',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg',
                    ins.tone === 'good' && 'bg-positive/15 text-positive',
                    ins.tone === 'warn' && 'bg-amber/15 text-amber',
                    ins.tone === 'info' && 'bg-surface text-primary',
                  )}
                >
                  <CategoryIcon icon={ins.emoji} className="size-4" />
                </span>
                <span className="min-w-0 wrap-anywhere">{ins.text}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="pb-1 text-center text-xs font-medium text-muted">
        Los valores en otras monedas se convierten a {base} con las tasas de cambio actuales.
      </p>
    </div>
  );
}

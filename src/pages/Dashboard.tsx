import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  PieChart as PieChartIcon,
  Plus,
  Repeat,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AccountIcon, EmojiBadge } from '../components/AccountIcon';
import { CashflowChart, CategoryDonut } from '../components/charts';
import { useShell } from '../components/layout/AppShell';
import { Money } from '../components/Money';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { ACCOUNT_TYPES, FREQUENCY_LABEL } from '../lib/constants';
import {
  alertsFor,
  type CategorySlice,
  categoryBreakdown,
  daysUntil,
  financialSummary,
  formatDateShort,
  formatDayLabel,
  getAccountBalance,
  getBudgetSpent,
  getPeriodInfo,
  incomeExpenseBetween,
  monthLongLabel,
  monthlyCashflow,
  sortTransactionsDesc,
  toBase,
} from '../lib/finance';
import { cn, convert, formatMoney, formatPercent, formatRate } from '../lib/utils';
import { useApp } from '../store/AppProvider';

function combineSlices(slices: CategorySlice[], max = 5): CategorySlice[] {
  if (slices.length <= max) return slices;
  const top = slices.slice(0, max - 1);
  const rest = slices.slice(max - 1);
  const amount = rest.reduce((s, x) => s + x.amount, 0);
  const pct = rest.reduce((s, x) => s + x.pct, 0);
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
      amount,
      pct,
    },
  ];
}

export default function Dashboard() {
  const { state, setHideBalances, postRecurring } = useApp();
  const { openTransaction } = useShell();
  const now = useMemo(() => new Date(), []);
  const state0 = state!;
  const { settings } = state0;
  const base = settings.baseCurrency;
  const currencies = settings.currencies;
  const hidden = settings.hideBalances;

  const currenciesList = currencies;
  const ves = currenciesList.find((c) => c.code === 'VES' && c.enabled);
  const usd = currenciesList.find((c) => c.code === 'USD' && c.enabled);
  const hasVes = Boolean(ves);
  const hasUsd = Boolean(usd);

  const summary = useMemo(() => financialSummary(state0), [state0]);
  const totalNet = summary.net;
  const month = useMemo(() => getPeriodInfo('month', now), [now]);
  const monthStats = useMemo(
    () => incomeExpenseBetween(state0, month.from, month.to),
    [state0, month],
  );
  const cashflow = useMemo(() => monthlyCashflow(state0, 6, now), [state0, now]);
  const breakdown = useMemo(
    () => categoryBreakdown(state0, month.from, month.to, 'expense'),
    [state0, month],
  );
  const donutSlices = useMemo(() => combineSlices(breakdown, 5), [breakdown]);
  const expenseTotal = breakdown.reduce((s, x) => s + x.amount, 0);

  const activeAccounts = state0.accounts.filter((a) => !a.archived);

  const budgetRows = useMemo(() => {
    return state0.budgets
      .map((b) => {
        const cat = state0.categories.find((c) => c.id === b.categoryId);
        const spent = getBudgetSpent(b, state0, now);
        const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
        return { budget: b, cat, spent, pct };
      })
      .filter((r) => r.cat)
      .sort((a, b) => b.pct - a.pct);
  }, [state0, now]);

  const recent = useMemo(() => sortTransactionsDesc(state0.transactions).slice(0, 5), [state0]);
  const upcoming = useMemo(
    () =>
      state0.recurring
        .filter((r) => r.active)
        .map((r) => ({ r, diff: daysUntil(r.nextDate) }))
        .filter((x) => x.diff <= 30)
        .sort((a, b) => a.diff - b.diff)
        .slice(0, 4),
    [state0],
  );

  const alerts = useMemo(() => alertsFor(state0, now), [state0, now]);
  const dateLabel = useMemo(() => {
    const s = format(now, "EEEE, d 'de' MMMM", { locale: es });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, [now]);

  const savingsRate = monthStats.income > 0 ? (monthStats.net / monthStats.income) * 100 : 0;

  // Equivalente en la otra moneda principal
  let secondaryLine: string | null = null;
  if (!hidden) {
    if (base !== 'VES' && hasVes) {
      const inVes = convert(totalNet, base, 'VES', currenciesList);
      secondaryLine = `≈ ${formatMoney(inVes, 'VES', currenciesList)}`;
    } else if (base === 'VES' && hasUsd) {
      const inUsd = convert(totalNet, 'VES', 'USD', currenciesList);
      secondaryLine = `≈ ${formatMoney(inUsd, 'USD', currenciesList)}`;
    }
  }
  const usdToVes = hasVes && ves ? convert(1, 'USD', 'VES', currenciesList) : null;

  return (
    <div className="animate-fade-up space-y-5">
      {/* Saludo */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[24px] leading-tight font-extrabold tracking-[-0.03em] text-text sm:text-[28px]">
            Hola, {state0.profile.name.split(' ')[0] || 'bienvenido'} 👋
          </h2>
          <p className="mt-1 text-[13px] font-semibold text-muted">{dateLabel}</p>
        </div>
        <div className="hidden sm:block xl:hidden">
          <Button onClick={() => openTransaction()}>
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            Nuevo movimiento
          </Button>
        </div>
      </div>

      {/* Hero patrimonio */}
      <section className="hero-pattern relative overflow-hidden rounded-[1.75rem] p-5 text-white shadow-[0_24px_50px_-28px_rgba(11,19,43,0.65)] sm:p-7">
        <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-emerald-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="pointer-events-none absolute top-6 right-8 h-24 w-24 rounded-full border border-white/10" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-bold tracking-wide text-white/60 uppercase">
                Patrimonio neto
              </span>
              <button
                type="button"
                onClick={() => setHideBalances(!hidden)}
                aria-label={hidden ? 'Mostrar montos' : 'Ocultar montos'}
                className="focus-ring flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-1.5 text-[36px] leading-none font-extrabold tracking-[-0.035em] text-white sm:text-[46px]">
              <Money value={totalNet} currency={base} className="text-white" />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] font-semibold text-white/65">
              {secondaryLine && <span>{secondaryLine}</span>}
              {usdToVes && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/75">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />1 USD = Bs.{' '}
                  {formatRate(usdToVes)}
                </span>
              )}
              {!hidden && summary.debt < 0 && (
                <span className="text-white/55">
                  Activos{' '}
                  <Money value={summary.liquid} currency={base} reveal className="text-white/80" />{' '}
                  · Deudas <Money value={summary.debt} currency={base} className="text-white/80" />
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[54%] lg:max-w-[560px]">
            <div className="rounded-2xl bg-white/[0.08] p-3 ring-1 ring-white/10 backdrop-blur-sm sm:p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                Ingresos
              </div>
              <div className="mt-1.5 truncate text-[15px] font-extrabold tracking-tight text-white sm:text-[19px]">
                <Money value={monthStats.income} currency={base} className="text-white" />
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold text-white/50">Este mes</div>
            </div>
            <div className="rounded-2xl bg-white/[0.08] p-3 ring-1 ring-white/10 backdrop-blur-sm sm:p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                <TrendingDown className="h-3.5 w-3.5" />
                Gastos
              </div>
              <div className="mt-1.5 truncate text-[15px] font-extrabold tracking-tight text-white sm:text-[19px]">
                <Money value={monthStats.expense} currency={base} className="text-white" />
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold text-white/50">Este mes</div>
            </div>
            <div className="rounded-2xl bg-white/[0.08] p-3 ring-1 ring-white/10 backdrop-blur-sm sm:p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                <Wallet className="h-3.5 w-3.5" />
                Ahorro
              </div>
              <div
                className={cn(
                  'mt-1.5 truncate text-[15px] font-extrabold tracking-tight sm:text-[19px]',
                  monthStats.net >= 0 ? 'text-white' : 'text-red-300',
                )}
              >
                <Money value={monthStats.net} currency={base} className="text-inherit" signed />
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold text-white/50">
                {monthStats.income > 0
                  ? `${formatPercent(savingsRate)} de tus ingresos`
                  : 'Sin ingresos aún'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primeros pasos (usuario nuevo) */}
      {state0.accounts.length === 0 && (
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-xl">
              🚀
            </span>
            <div>
              <h3 className="text-base font-extrabold text-text">Empieza en 3 pasos</h3>
              <p className="text-[12.5px] font-medium text-muted">
                De cero a tener tus finanzas bajo control en un par de minutos.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[12px] font-extrabold text-primary-fg">
                1
              </span>
              <h4 className="mt-3 text-sm font-extrabold text-text">Crea una cuenta</h4>
              <p className="mt-1 text-[12.5px] leading-relaxed font-medium text-muted">
                Banco, efectivo, Zinli, USDT… con su saldo actual y moneda.
              </p>
              <Link
                to="/accounts?new=1"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-extrabold text-primary hover:underline"
              >
                Ir a Cuentas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[12px] font-extrabold text-primary-fg">
                2
              </span>
              <h4 className="mt-3 text-sm font-extrabold text-text">Registra un movimiento</h4>
              <p className="mt-1 text-[12.5px] leading-relaxed font-medium text-muted">
                Un sueldo, una compra, una transferencia. Todo suma para las analíticas.
              </p>
              <button
                type="button"
                onClick={() => openTransaction()}
                className="mt-3 inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-extrabold text-primary hover:underline"
              >
                Nuevo movimiento <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[12px] font-extrabold text-primary-fg">
                3
              </span>
              <h4 className="mt-3 text-sm font-extrabold text-text">Define un presupuesto</h4>
              <p className="mt-1 text-[12.5px] leading-relaxed font-medium text-muted">
                Ponle un límite mensual a tus categorías y recibe avisos.
              </p>
              <Link
                to="/budgets?new=1"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-extrabold text-primary hover:underline"
              >
                Ir a Presupuestos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Cuentas */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-extrabold tracking-tight text-text">Tus cuentas</h3>
          <Link
            to="/accounts"
            className="inline-flex items-center gap-0.5 text-[12.5px] font-bold text-muted transition-colors hover:text-primary"
          >
            Ver todas <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pt-0.5 pb-2">
          {activeAccounts.map((a) => {
            const balance = getAccountBalance(a.id, state0);
            const converted = toBase(balance, a.currency, state0);
            return (
              <Link
                key={a.id}
                to="/accounts"
                className="card flex w-[190px] shrink-0 flex-col justify-between gap-4 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)] sm:w-[208px]"
              >
                <div className="flex items-center gap-2.5">
                  <AccountIcon icon={a.icon} color={a.color} size="md" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] leading-tight font-extrabold text-text">
                      {a.name}
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-bold text-faint">
                      {ACCOUNT_TYPES[a.type].label} · {a.currency}
                    </div>
                  </div>
                </div>
                <div>
                  <Money
                    value={balance}
                    currency={a.currency}
                    className={cn(
                      'block truncate text-[19px] leading-tight font-extrabold tracking-tight',
                      balance < 0 ? 'text-danger' : 'text-text',
                    )}
                  />
                  <div className="mt-1 text-[11px] font-semibold text-faint">
                    {a.currency !== base ? (
                      <>
                        ≈ <Money value={converted} currency={base} />
                      </>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
          <Link
            to="/accounts?new=1"
            className="flex w-[150px] shrink-0 flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-border bg-surface/40 px-4 py-6 text-center text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2">
              <Plus className="h-5 w-5" />
            </span>
            <span className="text-[12.5px] font-extrabold">Agregar cuenta</span>
          </Link>
        </div>
      </section>

      {/* Gráficos */}
      <div className="grid gap-5 xl:grid-cols-5">
        <section className="card p-4 sm:p-5 xl:col-span-3">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                Flujo de los últimos 6 meses
              </h3>
              <p className="mt-0.5 text-[12px] font-medium text-muted">
                Ingresos vs. gastos en {base}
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
          {state0.transactions.length > 0 ? (
            <CashflowChart data={cashflow} currency={base} currencies={currenciesList} />
          ) : (
            <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-border">
              <p className="px-6 text-center text-[13px] font-semibold text-muted">
                Cuando registres movimientos verás aquí tu flujo de ingresos y gastos.
              </p>
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5 xl:col-span-2">
          <div className="mb-1">
            <h3 className="text-[15px] font-extrabold tracking-tight text-text">
              Gastos por categoría
            </h3>
            <p className="mt-0.5 text-[12px] font-medium text-muted">
              Este mes · {monthLongLabel(now)}
            </p>
          </div>
          {breakdown.length > 0 ? (
            <>
              <CategoryDonut
                data={donutSlices}
                total={expenseTotal}
                currency={base}
                currencies={currenciesList}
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
              title="Sin gastos este mes"
              description="Registra un gasto para ver cómo se reparte tu dinero por categoría."
              className="py-8"
            />
          )}
        </section>
      </div>

      {/* Presupuestos + recientes */}
      <div className="grid gap-5 xl:grid-cols-5">
        <section className="card p-4 sm:p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-extrabold tracking-tight text-text">Presupuestos</h3>
              <p className="mt-0.5 text-[12px] font-medium text-muted">Ritmo de este mes</p>
            </div>
            <Link
              to="/budgets"
              className="inline-flex items-center gap-0.5 text-[12px] font-bold text-muted transition-colors hover:text-primary"
            >
              Ver todos <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {budgetRows.length > 0 ? (
            <div className="space-y-4">
              {budgetRows.slice(0, 4).map(({ budget, cat, spent, pct }) => {
                const over = pct >= 100;
                const warn = pct >= 75 && !over;
                const barColor = over ? 'var(--danger)' : warn ? 'var(--amber)' : 'var(--primary)';
                return (
                  <div key={budget.id}>
                    <div className="mb-1.5 flex items-center gap-2.5">
                      <EmojiBadge emoji={cat!.emoji} color={cat!.color} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-text">
                            {cat!.name}
                          </span>
                          <span
                            className={cn(
                              'shrink-0 text-[11.5px] font-extrabold',
                              over ? 'text-danger' : warn ? 'text-amber' : 'text-muted',
                            )}
                          >
                            {Math.round(pct)}%
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-semibold text-muted">
                          <Money value={spent} currency={budget.currency} /> de{' '}
                          <Money value={budget.limit} currency={budget.currency} />
                        </div>
                      </div>
                    </div>
                    <ProgressBar value={pct} color={barColor} height={7} />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<span className="text-2xl">🎯</span>}
              title="Sin presupuestos"
              description="Crea límites mensuales por categoría para controlar tus gastos."
              action={
                <Link
                  to="/budgets?new=1"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-bold text-primary-fg"
                >
                  <Plus className="h-4 w-4" /> Crear presupuesto
                </Link>
              }
              className="py-7"
            />
          )}
        </section>

        <section className="card p-4 sm:p-5 xl:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                Movimientos recientes
              </h3>
              <p className="mt-0.5 text-[12px] font-medium text-muted">Lo último que registraste</p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-0.5 text-[12px] font-bold text-muted transition-colors hover:text-primary"
            >
              Ver todos <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recent.length > 0 ? (
            <div className="-mx-1 divide-y divide-border/60">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} showDate onClick={() => openTransaction(tx)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<span className="text-2xl">🧾</span>}
              title="Aún no hay movimientos"
              description="Registra tu primer gasto o ingreso y aparecerá aquí."
              action={
                <Button size="sm" onClick={() => openTransaction()}>
                  <Plus className="h-4 w-4" /> Nuevo movimiento
                </Button>
              }
              className="py-7"
            />
          )}
        </section>
      </div>

      {/* Próximos vencimientos + recordatorios */}
      <div className="grid gap-5 xl:grid-cols-5">
        <section className="card p-4 sm:p-5 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-extrabold tracking-tight text-text">
                Próximos vencimientos
              </h3>
              <p className="mt-0.5 text-[12px] font-medium text-muted">
                Recurrentes de los próximos 30 días
              </p>
            </div>
            <Link
              to="/recurring"
              className="inline-flex items-center gap-0.5 text-[12px] font-bold text-muted transition-colors hover:text-primary"
            >
              Gestionar <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcoming.length > 0 ? (
            <div className="space-y-1">
              {upcoming.map(({ r, diff }) => {
                const cat = state0.categories.find((c) => c.id === r.categoryId);
                const acc = state0.accounts.find((a) => a.id === r.accountId);
                const due = diff <= 0;
                return (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-surface-2"
                  >
                    <EmojiBadge
                      emoji={cat?.emoji ?? (r.type === 'income' ? '💰' : '🔁')}
                      color={cat?.color ?? '#64748B'}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-bold text-text">{r.name}</div>
                      <div className="mt-0.5 truncate text-[11px] font-semibold text-muted">
                        {FREQUENCY_LABEL[r.frequency]} · {acc?.name ?? 'Cuenta'} ·{' '}
                        <span className={due ? 'font-bold text-amber' : ''}>
                          {due
                            ? formatDayLabel(r.nextDate)
                            : `${formatDateShort(r.nextDate)} (${diff === 1 ? 'mañana' : `en ${diff} días`})`}
                        </span>
                      </div>
                    </div>
                    <Money
                      value={r.type === 'expense' ? -r.amount : r.amount}
                      currency={r.currency}
                      signed={r.type === 'income'}
                      className={cn(
                        'shrink-0 text-[13px] font-extrabold tabular-nums',
                        r.type === 'income' ? 'text-primary' : 'text-text',
                      )}
                    />
                    {due && (
                      <Button size="sm" variant="soft" onClick={() => postRecurring(r.id)}>
                        Registrar
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-5">
              <Repeat className="h-5 w-5 shrink-0 text-faint" />
              <p className="text-[12.5px] font-semibold text-muted">
                No tienes pagos recurrentes en los próximos 30 días.
              </p>
            </div>
          )}
        </section>

        <section className="card p-4 sm:p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold tracking-tight text-text">Para no olvidar</h3>
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-bold text-muted">
              {alerts.length}
            </span>
          </div>
          {alerts.length > 0 ? (
            <div className="space-y-2">
              {alerts.slice(0, 3).map((a) => (
                <Link
                  key={a.id}
                  to={a.to}
                  className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-2 px-3 py-2.5 transition-colors hover:bg-surface-3"
                >
                  <span
                    className={cn(
                      'mt-0.5 h-2 w-2 shrink-0 rounded-full',
                      a.tone === 'danger'
                        ? 'bg-danger'
                        : a.tone === 'warning'
                          ? 'bg-amber'
                          : 'bg-info',
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] leading-snug font-bold text-text">
                      {a.title}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug font-medium text-muted">
                      {a.subtitle}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border px-4 py-6 text-center">
              <span className="text-2xl">🌤️</span>
              <p className="mt-2 text-[13px] font-extrabold text-text">Todo tranquilo</p>
              <p className="mt-0.5 text-[12px] font-medium text-muted">
                Sin presupuestos excedidos ni deudas vencidas.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

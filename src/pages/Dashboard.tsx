import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Eye,
  EyeOff,
  LayoutGrid,
  PieChart as PieChartIcon,
  PiggyBank,
  Plus,
  ReceiptText,
  RefreshCw,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AccountIcon, CategoryIcon, EmojiBadge } from '../components/AccountIcon';
import { ConversionCalculatorCard } from '../components/ConversionCalculatorCard';
import { CurrencyFlag } from '../components/CurrencyFlag';
import { CashflowChart, CategoryDonut } from '../components/charts';
import { useShell } from '../components/layout/AppShell';
import { Money } from '../components/Money';
import { RecurringLogo } from '../components/RecurringLogo';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import {
  ACCOUNT_TYPES,
  FREQUENCY_LABEL,
  HOME_CARD_DEFAULT,
  HOME_CARD_OPTIONS,
} from '../lib/constants';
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
import { cn, convert, formatMoney, formatPercent } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { HomeCardId } from '../types';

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
        emoji: 'package',
        color: 'var(--faint)',
      },
      amount,
      pct,
    },
  ];
}

const HERO_RATE_CODES = ['USD', 'EUR', 'USDT'] as const;
const HERO_RATE_STORAGE_KEY = 'marea:hero-rate';

export default function Dashboard() {
  const { state, setHideBalances, postRecurring, refreshRates, updateSettings } = useApp();
  const { openTransaction } = useShell();
  const now = useMemo(() => new Date(), []);
  const state0 = state!;
  const { settings } = state0;
  const base = settings.baseCurrency;
  const currencies = settings.currencies;
  const hidden = settings.hideBalances;

  const currenciesList = currencies;
  const ves = currenciesList.find((c) => c.code === 'VES' && c.enabled);
  const hasVes = Boolean(ves);
  const heroRateOptions = HERO_RATE_CODES.filter((code) =>
    currenciesList.some((c) => c.code === code && c.enabled),
  );
  const [selectedRateCode, setSelectedRateCode] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(HERO_RATE_STORAGE_KEY);
      if (saved && HERO_RATE_CODES.includes(saved as (typeof HERO_RATE_CODES)[number]))
        return saved;
    } catch {
      // ignora almacenamiento bloqueado
    }
    return HERO_RATE_CODES.includes(base as (typeof HERO_RATE_CODES)[number]) ? base : 'USD';
  });
  const [refreshingRates, setRefreshingRates] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);

  const activeHomeCards = settings.homeCards ?? HOME_CARD_DEFAULT;
  const hasCard = (id: HomeCardId) => activeHomeCards.includes(id);

  const toggleHomeCard = (id: HomeCardId) => {
    const exists = activeHomeCards.includes(id);
    const next = exists ? activeHomeCards.filter((c) => c !== id) : [...activeHomeCards, id];
    updateSettings({
      homeCards: next,
      ...(id === 'calculator' ? { showCalculatorOnHome: !exists } : {}),
    });
  };

  const heroCurrency = heroRateOptions.includes(
    selectedRateCode as (typeof HERO_RATE_CODES)[number],
  )
    ? selectedRateCode
    : (heroRateOptions[0] ?? base);

  const selectHeroCurrency = (code: string) => {
    setSelectedRateCode(code);
    try {
      localStorage.setItem(HERO_RATE_STORAGE_KEY, code);
    } catch {
      // ignora almacenamiento bloqueado
    }
  };

  const handleRefreshRates = async () => {
    setRefreshingRates(true);
    try {
      await refreshRates();
    } finally {
      setRefreshingRates(false);
    }
  };

  // En Inicio las cuentas internacionales conservan paridad en dólares y los bolívares se adaptan a la tasa elegida.
  const heroSummary = useMemo(() => financialSummary(state0, heroCurrency), [state0, heroCurrency]);
  const displayTotal = heroSummary.net;
  const displayLiquid = heroSummary.liquid;
  const displayDebt = heroSummary.debt;
  const heroRateInVes = hasVes ? convert(1, heroCurrency, 'VES', currenciesList) : null;
  const heroRateInUsd =
    !hasVes && heroCurrency !== 'USD' ? convert(1, heroCurrency, 'USD', currenciesList) : null;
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
  const savingsRate = monthStats.income > 0 ? (monthStats.net / monthStats.income) * 100 : 0;

  // Equivalente en bolívares según la tasa seleccionada en el panel
  let secondaryLine: string | null = null;
  if (!hidden) {
    if (hasVes) {
      const inVes = convert(displayTotal, heroCurrency, 'VES', currenciesList);
      secondaryLine = `≈ ${formatMoney(inVes, 'VES', currenciesList)}`;
    } else if (heroCurrency !== base) {
      secondaryLine = `≈ ${formatMoney(financialSummary(state0).net, base, currenciesList)}`;
    }
  }

  const showAccountsCard = activeAccounts.length > 0 && hasCard('accounts');
  const showRecentCard = state0.accounts.length > 0 && hasCard('recent');
  const showCategoriesCard = state0.accounts.length > 0 && hasCard('categories');
  const showCashflowCard = state0.accounts.length > 0 && hasCard('cashflow');
  const showBudgetsCard = state0.accounts.length > 0 && hasCard('budgets');
  const showUpcomingCard = hasCard('upcoming');
  const showAlertsCard = hasCard('alerts');
  const showCalculatorCard = hasCard('calculator');

  const metrics = [
    {
      label: 'Ingresos',
      icon: ArrowDownLeft,
      value: monthStats.income,
      tone: 'bg-positive-soft text-positive',
    },
    {
      label: 'Egresos',
      icon: ArrowUpRight,
      value: monthStats.expense,
      tone: 'bg-danger-soft text-danger',
    },
    {
      label: 'Ahorro',
      icon: PiggyBank,
      value: monthStats.net,
      tone: 'bg-primary-soft text-primary',
    },
  ];

  return (
    <div className="space-y-5">
      <div className={cn('grid gap-5', showAccountsCard && 'min-[1180px]:grid-cols-5')}>
        <section
          className={cn(
            'card flex min-w-0 flex-col overflow-hidden',
            showAccountsCard && 'min-[1180px]:col-span-3',
          )}
        >
          <div className="hero-pattern flex min-h-44 flex-1 flex-col justify-center px-5 py-6 sm:min-h-52 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold">Saldo total · {heroCurrency}</h2>
                <button
                  type="button"
                  onClick={() => setHideBalances(!hidden)}
                  aria-label={hidden ? 'Mostrar montos' : 'Ocultar montos'}
                  className="focus-ring flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/12 transition-colors hover:bg-white/22"
                >
                  {hidden ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                </button>
              </div>
              {heroRateOptions.length > 0 && (
                <fieldset
                  aria-label="Moneda y tasa del saldo total"
                  className="m-0 inline-flex items-center gap-1 rounded-full border-0 bg-white/14 p-1 backdrop-blur-[2px]"
                >
                  {heroRateOptions.map((code) => {
                    const active = code === heroCurrency;
                    return (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectHeroCurrency(code)}
                        className={cn(
                          'focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold transition-all',
                          active
                            ? 'bg-white text-navy shadow-sm'
                            : 'text-white/90 hover:bg-white/14',
                        )}
                      >
                        <CurrencyFlag
                          code={code}
                          className={active ? 'ring-navy/15' : 'ring-white/30'}
                        />
                        {code}
                      </button>
                    );
                  })}
                </fieldset>
              )}
            </div>
            <Money
              value={displayTotal}
              currency={heroCurrency}
              className={cn(
                'mt-2 leading-tight font-extrabold tracking-[-0.045em] wrap-anywhere tabular-nums',
                !hidden && Math.abs(displayTotal) >= 100000
                  ? 'text-2xl sm:text-4xl'
                  : 'text-[34px] sm:text-5xl',
              )}
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold">
              {secondaryLine && <span className="wrap-anywhere">{secondaryLine}</span>}
              {(heroRateInVes !== null || heroRateInUsd !== null) && (
                <button
                  type="button"
                  onClick={() => void handleRefreshRates()}
                  disabled={refreshingRates}
                  title="Actualizar tasas desde ve.dolarapi.com"
                  className="focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-navy/55 px-2.5 py-1 text-xs font-bold text-white ring-1 ring-white/15 backdrop-blur-xs transition-colors hover:bg-navy/70 disabled:opacity-70"
                >
                  <CurrencyFlag code={heroCurrency} className="size-3.5 ring-white/30" />
                  <span>
                    1 {heroCurrency} ={' '}
                    {hidden
                      ? `${hasVes ? 'Bs.' : '$'} ••••••`
                      : heroRateInVes !== null
                        ? formatMoney(heroRateInVes, 'VES', currenciesList)
                        : formatMoney(heroRateInUsd ?? 1, 'USD', currenciesList)}
                  </span>
                  <RefreshCw
                    className={cn('size-3', refreshingRates && 'animate-spin')}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            {!hidden && heroSummary.debt < 0 && (
              <p className="mt-2 text-xs font-semibold">
                Activos <Money value={displayLiquid} currency={heroCurrency} /> · Deudas{' '}
                <Money value={displayDebt} currency={heroCurrency} />
              </p>
            )}
          </div>
          <div className="p-4 sm:px-7 sm:py-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-1">
              <h2 className="text-sm font-extrabold text-text first-letter:uppercase">
                {monthLongLabel(now)}
              </h2>
              {monthStats.income > 0 && !hidden && (
                <span className="text-xs font-semibold text-muted">
                  {formatPercent(savingsRate)} de ahorro
                </span>
              )}
            </div>
            <dl className="grid grid-cols-3 divide-x divide-border">
              {metrics.map(({ label, icon: Icon, value, tone }) => (
                <div key={label} className="min-w-0 px-2 first:pl-0 last:pr-0 sm:px-5">
                  <dt className="flex items-center gap-1 text-xs font-semibold text-muted sm:gap-2 sm:text-sm">
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-lg max-[375px]:hidden sm:size-7',
                        tone,
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    {label}
                  </dt>
                  <dd
                    className={cn(
                      'mt-1.5 text-sm font-extrabold tracking-tight wrap-anywhere tabular-nums sm:text-lg xl:text-xl',
                      value < 0 && 'text-danger',
                    )}
                  >
                    <Money
                      value={value}
                      currency={base}
                      compact={Math.abs(value) >= 10000}
                      className="sm:hidden"
                    />
                    <Money value={value} currency={base} className="hidden sm:inline" />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {showAccountsCard && (
          <section className="card min-w-0 p-4 sm:p-5 min-[1180px]:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-extrabold tracking-tight">Tus cuentas</h2>
              <Link
                to="/accounts"
                className="inline-flex min-h-8 items-center gap-1 text-[13px] font-bold text-primary hover:underline"
              >
                Ver todas <ChevronRight className="size-4" />
              </Link>
            </div>
            <div className="divide-y divide-border/70">
              {activeAccounts.slice(0, 5).map((a) => {
                const balance = getAccountBalance(a.id, state0);
                return (
                  <Link
                    key={a.id}
                    to="/accounts"
                    className="group flex items-center gap-3 rounded-lg py-2"
                  >
                    <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold group-hover:text-primary">
                        {a.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-medium text-muted">
                        {ACCOUNT_TYPES[a.type].label} · {a.currency}
                      </p>
                    </div>
                    <div className="max-w-[48%] text-right text-sm font-extrabold wrap-anywhere tabular-nums">
                      <Money
                        value={balance}
                        currency={a.currency}
                        className={balance < 0 ? 'text-danger' : 'text-text'}
                      />
                      {a.currency !== base && !hidden && (
                        <p className="mt-0.5 text-xs font-medium text-muted">
                          ≈ <Money value={toBase(balance, a.currency, state0)} currency={base} />
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
            {activeAccounts.length < 5 && (
              <Link
                to="/accounts?new=1"
                className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-bold text-primary hover:bg-primary-soft"
              >
                <Plus className="size-4" /> Agregar cuenta
              </Link>
            )}
          </section>
        )}
      </div>

      {showCalculatorCard && <ConversionCalculatorCard />}

      {/* Primeros pasos (usuario nuevo) */}
      {state0.accounts.length === 0 && (
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-xl">
              <Wallet className="size-5 text-primary" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-text">Empieza en 3 pasos</h2>
              <p className="text-[12.5px] font-medium text-muted">
                Agrega una cuenta para registrar tus primeros movimientos.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface-2 p-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[12px] font-extrabold text-primary-fg">
                1
              </span>
              <h3 className="mt-3 text-sm font-extrabold text-text">Crea una cuenta</h3>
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
              <h3 className="mt-3 text-sm font-extrabold text-text">Registra un movimiento</h3>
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
              <h3 className="mt-3 text-sm font-extrabold text-text">Define un presupuesto</h3>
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

      {(showRecentCard || showCategoriesCard) && (
        <div
          className={cn(
            'grid gap-5',
            showRecentCard && showCategoriesCard && 'min-[1180px]:grid-cols-5',
          )}
        >
          {showRecentCard && (
            <section
              className={cn(
                'card min-w-0 p-4 sm:p-5',
                showCategoriesCard && 'min-[1180px]:col-span-3',
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-text">
                    Movimientos recientes
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">
                    Últimos ingresos, egresos y transferencias
                  </p>
                </div>
                <Link
                  to="/transactions"
                  className="inline-flex items-center gap-0.5 min-h-8 text-[13px] font-bold text-primary transition-colors hover:underline"
                >
                  Ver todos <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recent.length > 0 ? (
                <div className="-mx-1 divide-y divide-border/60">
                  {recent.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      showDate
                      onClick={() => openTransaction(tx)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<ReceiptText className="size-6" />}
                  title="Aún no hay movimientos"
                  description="Registra tu primer egreso o ingreso y aparecerá aquí."
                  action={
                    <Button size="sm" onClick={() => openTransaction()}>
                      <Plus className="h-4 w-4" /> Nuevo movimiento
                    </Button>
                  }
                  className="py-7"
                />
              )}
            </section>
          )}
          {showCategoriesCard && (
            <section
              className={cn('card min-w-0 p-4 sm:p-5', showRecentCard && 'min-[1180px]:col-span-2')}
            >
              <div className="mb-1">
                <h2 className="text-base font-extrabold tracking-tight text-text">
                  Egresos por categoría
                </h2>
                <p className="mt-0.5 text-[12px] font-medium text-muted">{monthLongLabel(now)}</p>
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
                        <span className="flex min-w-0 flex-1 items-center gap-1.5 font-bold text-text">
                          <CategoryIcon icon={s.category.emoji} className="size-3.5 text-muted" />
                          <span className="truncate">{s.category.name}</span>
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
                  title="Sin egresos este mes"
                  description="Registra un egreso para ver cómo se reparte tu dinero por categoría."
                  className="py-8"
                />
              )}
            </section>
          )}
        </div>
      )}

      {(showCashflowCard || showBudgetsCard) && (
        <div
          className={cn(
            'grid gap-5',
            showCashflowCard && showBudgetsCard && 'min-[1180px]:grid-cols-5',
          )}
        >
          {showCashflowCard && (
            <section
              className={cn(
                'card min-w-0 p-4 sm:p-5',
                showBudgetsCard && 'min-[1180px]:col-span-3',
              )}
            >
              <div className="mb-6 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-text">
                    Flujo de los últimos 6 meses
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">
                    Ingresos vs. egresos en {base}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] font-bold text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Ingresos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-outflow" /> Egresos
                  </span>
                </div>
              </div>
              {state0.transactions.length > 0 ? (
                <CashflowChart data={cashflow} currency={base} />
              ) : (
                <div className="flex h-[240px] items-center justify-center rounded-2xl border border-dashed border-border">
                  <p className="px-6 text-center text-[13px] font-semibold text-muted">
                    Cuando registres movimientos verás aquí tu flujo de ingresos y egresos.
                  </p>
                </div>
              )}
            </section>
          )}
          {showBudgetsCard && (
            <section
              className={cn(
                'card min-w-0 p-4 sm:p-5',
                showCashflowCard && 'min-[1180px]:col-span-2',
              )}
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-text">
                    Presupuestos
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">Ritmo de este mes</p>
                </div>
                <Link
                  to="/budgets"
                  className="inline-flex items-center gap-0.5 min-h-8 text-[13px] font-bold text-primary transition-colors hover:underline"
                >
                  Ver todos <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {budgetRows.length > 0 ? (
                <div className="space-y-4">
                  {budgetRows.slice(0, 4).map(({ budget, cat, spent, pct }) => {
                    const over = pct >= 100;
                    const warn = pct >= 85 && !over;
                    const barColor = over
                      ? 'var(--danger)'
                      : warn
                        ? 'var(--amber)'
                        : 'var(--primary)';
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
                        <ProgressBar label={cat!.name} value={pct} color={barColor} height={7} />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={<PiggyBank className="size-6" />}
                  title="Sin presupuestos"
                  description="Crea límites mensuales por categoría para controlar tus egresos."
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
          )}
        </div>
      )}

      {/* Próximos vencimientos + recordatorios */}
      {(showUpcomingCard || showAlertsCard) && (
        <div
          className={cn(
            'grid gap-5',
            showUpcomingCard && showAlertsCard && 'min-[1180px]:grid-cols-5',
          )}
        >
          {showUpcomingCard && (
            <section
              className={cn('card min-w-0 p-4 sm:p-5', showAlertsCard && 'min-[1180px]:col-span-3')}
            >
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-text">
                    Próximos vencimientos
                  </h2>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">
                    Recurrentes de los próximos 30 días
                  </p>
                </div>
                <Link
                  to="/recurring"
                  className="inline-flex items-center gap-0.5 min-h-8 text-[13px] font-bold text-primary transition-colors hover:underline"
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
                        <RecurringLogo
                          domain={r.domain}
                          fallbackEmoji={
                            cat?.emoji ?? (r.type === 'income' ? 'banknote' : 'repeat')
                          }
                          fallbackColor={cat?.color ?? '#64748B'}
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
                            r.type === 'income' ? 'text-positive' : 'text-text',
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
          )}

          {showAlertsCard && (
            <section
              className={cn(
                'card min-w-0 p-4 sm:p-5',
                showUpcomingCard && 'min-[1180px]:col-span-2',
              )}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold tracking-tight text-text">
                  Para no olvidar
                </h2>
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
                  <CircleCheck className="size-6 text-positive" />
                  <p className="mt-2 text-[13px] font-extrabold text-text">Todo tranquilo</p>
                  <p className="mt-0.5 text-[12px] font-medium text-muted">
                    Sin presupuestos excedidos ni deudas vencidas.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Personalización de tarjetas visibles en Inicio */}
      <section className="card p-4 sm:p-5" aria-label="Personalizar tarjetas de Inicio">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <LayoutGrid className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-text sm:text-base">Tarjetas en Inicio</h2>
              <p className="text-xs font-medium text-muted">
                {activeHomeCards.length} de {HOME_CARD_OPTIONS.length} activas · El saldo total
                siempre se muestra arriba.
              </p>
            </div>
          </div>
          <Button
            variant={customizerOpen ? 'soft' : 'secondary'}
            size="sm"
            onClick={() => setCustomizerOpen((v) => !v)}
            aria-expanded={customizerOpen}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
            {customizerOpen ? 'Listo' : 'Elegir tarjetas'}
          </Button>
        </div>

        {customizerOpen && (
          <div className="mt-4 space-y-3 border-t border-border pt-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_CARD_OPTIONS.map((opt) => {
                const enabled = hasCard(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleHomeCard(opt.id)}
                    className={cn(
                      'focus-ring flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors',
                      enabled
                        ? 'border-primary/40 bg-primary-soft/60 text-text'
                        : 'border-border bg-surface-2/60 text-muted hover:bg-surface-2 hover:text-text',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                        enabled
                          ? 'border-primary bg-primary text-primary-fg'
                          : 'border-border-strong bg-surface text-transparent',
                      )}
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold text-text">{opt.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug font-medium text-muted">
                        {opt.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateSettings({
                    homeCards: [...HOME_CARD_DEFAULT],
                    showCalculatorOnHome: false,
                  })
                }
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Dejar las 2 predeterminadas
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

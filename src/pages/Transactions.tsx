import {
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AccountIcon, EmojiBadge } from '../components/AccountIcon';
import { useShell } from '../components/layout/AppShell';
import { Money } from '../components/Money';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { Field, Segmented } from '../components/ui/Controls';
import { DatePicker } from '../components/ui/DatePicker';
import { EmptyState } from '../components/ui/Feedback';
import { Select } from '../components/ui/Select';
import { getCommissionMethodLabel } from '../lib/commissions';
import { formatDayLabel, sortTransactionsDesc, toBase, txFee } from '../lib/finance';
import { cn, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Transaction, TxType } from '../types';

type TypeFilter = 'all' | TxType;

export default function Transactions() {
  const { state } = useApp();
  const { openTransaction } = useShell();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(80);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortTransactionsDesc(state0.transactions).filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (
        accountFilter !== 'all' &&
        t.accountId !== accountFilter &&
        t.toAccountId !== accountFilter
      )
        return false;
      if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
      if (fromDate && t.date < fromDate) return false;
      if (toDate && t.date > toDate) return false;
      if (q) {
        const cat = state0.categories.find((c) => c.id === t.categoryId);
        const acc = state0.accounts.find((a) => a.id === t.accountId);
        const toAcc = state0.accounts.find((a) => a.id === t.toAccountId);
        const haystack =
          `${t.note ?? ''} ${cat?.name ?? ''} ${acc?.name ?? ''} ${toAcc?.name ?? ''} ${getCommissionMethodLabel(t.feeMethod) ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [state0, query, typeFilter, accountFilter, categoryFilter, fromDate, toDate]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    // El neto diario incluye todo el día aunque «Mostrar más» divida sus filas.
    const dailyNet = new Map<string, number>();
    for (const t of filtered) {
      const fee = txFee(t);
      if (t.type === 'transfer') {
        if (fee > 0) {
          const feeBase = toBase(fee, t.currency, state0);
          expense += feeBase;
          dailyNet.set(t.date, (dailyNet.get(t.date) ?? 0) - feeBase);
        }
        continue;
      }
      const amount = toBase(t.type === 'expense' ? t.amount + fee : t.amount, t.currency, state0);
      if (t.type === 'income') income += amount;
      else expense += amount;
      const change = t.type === 'income' ? amount : -amount;
      dailyNet.set(t.date, (dailyNet.get(t.date) ?? 0) + change);
    }
    return {
      income: roundTo(income),
      expense: roundTo(expense),
      net: roundTo(income - expense),
      dailyNet,
    };
  }, [filtered, state0]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of filtered.slice(0, visibleCount)) {
      const list = map.get(t.date);
      if (list) list.push(t);
      else map.set(t.date, [t]);
    }
    return Array.from(map.entries());
  }, [filtered, visibleCount]);

  const activeFilterCount =
    (accountFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (fromDate ? 1 : 0) +
    (toDate ? 1 : 0);

  const clearFilters = () => {
    setAccountFilter('all');
    setCategoryFilter('all');
    setFromDate('');
    setToDate('');
  };

  const clearAll = () => {
    setQuery('');
    setTypeFilter('all');
    clearFilters();
  };

  const categoryOptions = state0.categories.filter((c) => {
    if (typeFilter === 'income') return c.type === 'income';
    if (typeFilter === 'expense') return c.type === 'expense';
    return true;
  });

  const handleTypeChange = (next: TypeFilter) => {
    setTypeFilter(next);
    setCategoryFilter('all');
    setVisibleCount(80);
  };

  const hasAny = state0.transactions.length > 0;
  const hasActiveFilters = Boolean(query.trim()) || typeFilter !== 'all' || activeFilterCount > 0;

  const summary = [
    {
      label: 'Ingresos',
      amount: totals.income,
      icon: ArrowDownLeft,
      tone: 'bg-positive-soft text-positive',
    },
    {
      label: 'Egresos',
      amount: totals.expense,
      icon: ArrowUpRight,
      tone: 'bg-danger-soft text-danger',
    },
    {
      label: 'Balance',
      amount: totals.net,
      icon: Wallet,
      tone: 'bg-primary-soft text-primary',
      signed: true,
    },
  ];

  return (
    <div className="animate-fade-up space-y-5">
      <dl
        data-tour="tour-tx-summary"
        aria-label="Resumen de movimientos"
        className="card grid grid-cols-3 divide-x divide-border py-4 sm:py-5"
      >
        {summary.map(({ label, amount, icon: Icon, tone, signed }) => (
          <div
            key={label}
            className="min-w-0 px-2 text-center sm:px-4 lg:relative lg:px-5 lg:pl-20 lg:text-left"
          >
            <dt className="flex flex-col items-center gap-2 text-xs font-bold text-muted sm:text-sm lg:items-start">
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-xl lg:absolute lg:top-1/2 lg:left-5 lg:h-11 lg:w-11 lg:-translate-y-1/2',
                  tone,
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4 lg:h-5 lg:w-5" />
              </span>
              {label}
            </dt>
            <dd className="mt-1 text-sm leading-tight font-extrabold tracking-tight wrap-anywhere text-text tabular-nums sm:text-xl xl:text-2xl">
              <Money value={amount} currency={base} signed={signed} compact className="xl:hidden" />
              <Money value={amount} currency={base} signed={signed} className="hidden xl:inline" />
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="history-title" className="card overflow-hidden">
        <div data-tour="tour-tx-controls" className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 id="history-title" className="text-lg font-extrabold tracking-tight text-text">
                Historial
              </h2>
              <span
                aria-live="polite"
                aria-atomic="true"
                className="rounded-full bg-primary-soft px-2 py-1 text-xs font-bold text-primary tabular-nums"
              >
                {filtered.length}
                <span className="sr-only"> movimiento{filtered.length === 1 ? '' : 's'}</span>
              </span>
            </div>

            <Button
              variant={showFilters || activeFilterCount > 0 ? 'soft' : 'secondary'}
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls={showFilters ? 'transaction-filters' : undefined}
            >
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-extrabold text-primary-fg">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>

          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(80);
                }}
                placeholder="Buscar por nota, categoría o cuenta…"
                aria-label="Buscar movimientos"
                className={cn('field h-11 pl-10 text-sm', query && 'pr-11')}
              />
              {query && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2 -translate-y-1/2"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Segmented<TypeFilter>
              value={typeFilter}
              onChange={handleTypeChange}
              size="sm"
              mobileGrid
              className="xl:max-w-lg xl:shrink-0"
              options={[
                { value: 'all', label: 'Todos' },
                { value: 'expense', label: 'Egresos' },
                { value: 'income', label: 'Ingresos' },
                { value: 'transfer', label: 'Transferencias' },
              ]}
            />
          </div>

          {showFilters && (
            <div
              id="transaction-filters"
              className="animate-fade-in space-y-3 border-t border-border pt-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Field className="min-w-0" label="Cuenta">
                  <Select
                    aria-label="Filtrar por cuenta"
                    value={accountFilter}
                    onChange={setAccountFilter}
                    options={[
                      { value: 'all', label: 'Todas las cuentas' },
                      ...state0.accounts.map((a) => ({
                        value: a.id,
                        label: `${a.name}${a.archived ? ' (archivada)' : ''}`,
                        hint: a.currency,
                        icon: (
                          <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />
                        ),
                      })),
                    ]}
                  />
                </Field>
                <Field className="min-w-0" label="Categoría">
                  <Select
                    aria-label="Filtrar por categoría"
                    value={categoryFilter}
                    onChange={setCategoryFilter}
                    disabled={typeFilter === 'transfer'}
                    searchable={categoryOptions.length > 8}
                    options={[
                      { value: 'all', label: 'Todas las categorías' },
                      ...categoryOptions.map((c) => ({
                        value: c.id,
                        label: c.name,
                        icon: <EmojiBadge emoji={c.emoji} color={c.color} size="sm" />,
                      })),
                    ]}
                  />
                </Field>
                <Field className="min-w-0" label="Desde">
                  <DatePicker
                    aria-label="Desde"
                    value={fromDate}
                    onChange={setFromDate}
                    allowClear
                    placeholder="Cualquier fecha"
                  />
                </Field>
                <Field className="min-w-0" label="Hasta">
                  <DatePicker
                    aria-label="Hasta"
                    value={toDate}
                    onChange={setToDate}
                    allowClear
                    placeholder="Cualquier fecha"
                  />
                </Field>
              </div>

              {activeFilterCount > 0 && (
                <div className="text-right">
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    <X aria-hidden="true" className="h-4 w-4" />
                    Limpiar filtros
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {!hasAny ? (
          <EmptyState
            icon={<ReceiptText className="h-6 w-6" />}
            title="Aún no tienes movimientos"
            description="Registra tu primer egreso, ingreso o transferencia para ver tu historial por día."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="Sin resultados"
            description="No encontramos movimientos que coincidan con tu búsqueda o filtros."
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={clearAll}>
                  Limpiar búsqueda y filtros
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {grouped.map(([date, items]) => (
              <div key={date}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y border-border bg-surface-2 px-4 py-2 sm:px-5">
                  <h3 className="text-sm font-extrabold tracking-tight text-text first-letter:uppercase">
                    <time dateTime={date}>{formatDayLabel(date)}</time>
                  </h3>
                  <div className="ml-auto min-w-0 text-right text-xs font-semibold wrap-anywhere text-muted">
                    Neto{' '}
                    <Money
                      value={roundTo(totals.dailyNet.get(date) ?? 0)}
                      currency={base}
                      signed
                      className="ml-1 text-sm font-extrabold text-text tabular-nums"
                    />
                  </div>
                </div>
                <div className="divide-y divide-border/60 px-2 py-1 sm:px-3">
                  {items.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} onClick={() => openTransaction(tx)} />
                  ))}
                </div>
              </div>
            ))}
            {filtered.length > visibleCount && (
              <div className="border-t border-border p-4 text-center">
                <Button variant="secondary" onClick={() => setVisibleCount((v) => v + 80)}>
                  Mostrar más ({filtered.length - visibleCount} restantes)
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

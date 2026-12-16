import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useShell } from '../components/layout/AppShell';
import { TransactionRow } from '../components/TransactionRow';
import { Button } from '../components/ui/Button';
import { Field, Segmented } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { formatDayLabel, sortTransactionsDesc, toBase } from '../lib/finance';
import { cn, formatMoney } from '../lib/utils';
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
  const currencies = state0.settings.currencies;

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
          `${t.note ?? ''} ${cat?.name ?? ''} ${acc?.name ?? ''} ${toAcc?.name ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [state0, query, typeFilter, accountFilter, categoryFilter, fromDate, toDate]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === 'income') income += toBase(t.amount, t.currency, state0);
      else if (t.type === 'expense') expense += toBase(t.amount, t.currency, state0);
    }
    return { income, expense, net: income - expense };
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

  return (
    <div className="animate-fade-up space-y-4">
      {/* Resumen del filtro */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="card flex items-center gap-3 p-3.5 sm:p-4">
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary sm:flex">
            <ArrowDownLeft className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Ingresos</div>
            <div className="mt-0.5 truncate text-[15px] font-extrabold tracking-tight text-text sm:text-[19px]">
              <span className="tabular-nums">
                {formatMoney(totals.income, base, currencies, { compact: true })}
              </span>
            </div>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-3.5 sm:p-4">
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber sm:flex">
            <ArrowUpRight className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Gastos</div>
            <div className="mt-0.5 truncate text-[15px] font-extrabold tracking-tight text-text sm:text-[19px]">
              <span className="tabular-nums">
                {formatMoney(totals.expense, base, currencies, { compact: true })}
              </span>
            </div>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-3.5 sm:p-4">
          <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info sm:flex">
            <ArrowLeftRight className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">Balance</div>
            <div
              className={cn(
                'mt-0.5 truncate text-[15px] font-extrabold tracking-tight sm:text-[19px]',
                totals.net >= 0 ? 'text-text' : 'text-danger',
              )}
            >
              <span className="tabular-nums">
                {formatMoney(totals.net, base, currencies, { compact: true, signed: true })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="card space-y-3 p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(80);
              }}
              placeholder="Buscar por nota, categoría o cuenta…"
              aria-label="Buscar movimientos"
              className="field h-11 rounded-xl pr-9 pl-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="focus-ring absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-faint hover:bg-surface-3 hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={showFilters || activeFilterCount > 0 ? 'soft' : 'secondary'}
              className="flex-1 sm:flex-none"
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10.5px] font-extrabold text-primary-fg">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            <Button className="flex-1 sm:flex-none" onClick={() => openTransaction()}>
              <Plus className="h-4 w-4" strokeWidth={2.6} />
              Nuevo
            </Button>
          </div>
        </div>

        <Segmented<TypeFilter>
          value={typeFilter}
          onChange={handleTypeChange}
          size="sm"
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'expense', label: 'Gastos' },
            { value: 'income', label: 'Ingresos' },
            { value: 'transfer', label: 'Transferencias' },
          ]}
        />

        {showFilters && (
          <div className="animate-fade-in space-y-3 rounded-2xl border border-border bg-surface-2 p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Cuenta">
                <select
                  className="field"
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                >
                  <option value="all">Todas las cuentas</option>
                  {state0.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.archived ? ' (archivada)' : ''}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Categoría">
                <select
                  className="field"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  disabled={typeFilter === 'transfer'}
                >
                  <option value="all">Todas las categorías</option>
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Desde">
                <input
                  type="date"
                  className="field"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </Field>
              <Field label="Hasta">
                <input
                  type="date"
                  className="field"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11.5px] font-semibold text-muted">
                {filtered.length} movimiento{filtered.length === 1 ? '' : 's'} encontrado
                {filtered.length === 1 ? '' : 's'}
              </p>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="cursor-pointer text-[12px] font-extrabold text-primary hover:underline"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Lista */}
      {!hasAny ? (
        <div className="card">
          <EmptyState
            icon={<span className="text-2xl">🧾</span>}
            title="Aún no tienes movimientos"
            description="Registra tu primer gasto, ingreso o transferencia. Aquí verás todo tu historial agrupado por día."
            action={
              <Button onClick={() => openTransaction()}>
                <Plus className="h-4 w-4" /> Nuevo movimiento
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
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
        </div>
      ) : (
        <div className="card overflow-hidden">
          {grouped.map(([date, items], groupIdx) => (
            <div key={date} className={cn(groupIdx > 0 && 'border-t border-border')}>
              <div className="flex items-center justify-between bg-surface-2/50 px-5 py-2">
                <span className="text-[11.5px] font-extrabold tracking-wide text-muted uppercase">
                  {formatDayLabel(date)}
                </span>
                <span className="text-[11px] font-semibold text-faint">{items.length} mov.</span>
              </div>
              <div className="divide-y divide-border/50 px-2 py-1">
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
        </div>
      )}
    </div>
  );
}

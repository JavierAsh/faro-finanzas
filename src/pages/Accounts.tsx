import { ChevronDown, Pencil, Plus, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AccountIcon } from '../components/AccountIcon';
import { AccountModal } from '../components/AccountModal';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';
import { ACCOUNT_TYPES } from '../lib/constants';
import {
  accountTransactionsCount,
  getAccountBalance,
  netWorth,
  toBase,
  totalByCurrency,
} from '../lib/finance';
import { cn } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Account } from '../types';

export default function Accounts() {
  const { state } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

  const active = state0.accounts.filter((a) => !a.archived);
  const archived = state0.accounts.filter((a) => a.archived);

  const totalsByCurrency = useMemo(
    () => Object.entries(totalByCurrency(state0)).filter(([, value]) => Math.abs(value) > 0.004),
    [state0],
  );
  const netTotal = useMemo(() => netWorth(state0), [state0]);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (a: Account) => {
    setEditing(a);
    setModalOpen(true);
  };

  return (
    <div className="animate-fade-up space-y-5">
      {/* Resumen */}
      <section
        data-tour="tour-accounts-summary"
        className="hero-pattern card flex min-h-48 flex-col justify-center border-0 p-5 text-white sm:p-7"
      >
        <div className="min-w-0 wrap-anywhere">
          <h2 className="text-sm font-bold">Saldo total · {base}</h2>
          <Money
            value={netTotal}
            currency={base}
            className="mt-1 block text-3xl leading-tight font-extrabold tracking-tight tabular-nums sm:text-4xl lg:text-5xl"
          />
          {totalsByCurrency.length > 0 && (
            <dl
              aria-label="Saldos de las cuentas activas por moneda"
              className="mt-4 flex flex-wrap gap-2"
            >
              {totalsByCurrency.map(([code, value]) => (
                <div
                  key={code}
                  className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 rounded-xl bg-navy/65 px-2 py-1.5 sm:gap-x-2 sm:px-3 sm:py-2"
                >
                  <dt className="text-xs font-bold">{code}</dt>
                  <dd className="text-sm font-extrabold tabular-nums">
                    <Money value={value} currency={code} showSymbol={false} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {state0.accounts.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Wallet className="h-6 w-6" />}
            title="Agrega tu primera cuenta"
            description="Registra tus bancos, efectivo, billeteras digitales, tarjetas o cripto con su saldo actual. Podrás tenerlas en bolívares, dólares, euros y más."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Nueva cuenta
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <div
              data-tour="tour-accounts-list"
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-text">
                Cuentas activas
                <span className="rounded-lg bg-primary-soft px-2 py-1 text-xs font-bold text-primary">
                  {active.length}
                </span>
              </h2>
              <Button onClick={openNew}>
                <Plus className="size-4" />
                Nueva cuenta
              </Button>
            </div>
            {active.some((a) => !a.includeInNetWorth) && totalsByCurrency.length > 0 && (
              <p className="text-sm font-medium text-muted">
                Los saldos por moneda incluyen las cuentas fuera del saldo total.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {active.map((a) => {
                const balance = getAccountBalance(a.id, state0);
                const converted = toBase(balance, a.currency, state0);
                const meta = ACCOUNT_TYPES[a.type];
                const txCount = accountTransactionsCount(a.id, state0);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => openEdit(a)}
                    className="card focus-ring group flex min-w-0 cursor-pointer flex-col gap-4 p-4 text-left wrap-anywhere transition hover:border-primary/50 hover:shadow-[var(--shadow-pop)] sm:p-5"
                  >
                    <span className="flex items-center gap-3">
                      <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-base leading-tight font-extrabold tracking-tight text-text">
                          <span className="sr-only">Editar cuenta </span>
                          {a.name}
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-muted">
                          {meta.label} · {a.currency}
                        </span>
                      </span>
                      <Pencil
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-primary group-focus-visible:text-primary"
                      />
                    </span>

                    <span>
                      <span className="text-xs font-semibold text-muted">Saldo actual</span>
                      <Money
                        value={balance}
                        currency={a.currency}
                        className={cn(
                          'mt-1 block text-2xl leading-tight font-extrabold tracking-tight tabular-nums',
                          balance < 0 ? 'text-danger' : 'text-text',
                        )}
                      />
                      {a.currency !== base && (
                        <span className="mt-1 block text-xs font-semibold text-muted tabular-nums">
                          ≈ <Money value={converted} currency={base} />
                        </span>
                      )}
                    </span>
                    <span className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs font-semibold text-muted">
                      <span>
                        {a.includeInNetWorth ? 'En tu saldo total' : 'Fuera del saldo total'}
                      </span>
                      <span>
                        {txCount} movimiento{txCount === 1 ? '' : 's'}
                      </span>
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={openNew}
                className="card focus-ring flex min-h-24 cursor-pointer items-center justify-center gap-3 border-dashed border-primary/40 bg-primary-soft/40 p-5 text-primary shadow-none transition-colors hover:border-primary hover:bg-primary-soft sm:flex-col sm:gap-2"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft">
                  <Plus aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="text-sm font-extrabold">Agregar cuenta</span>
              </button>
            </div>
          </section>

          {archived.length > 0 && (
            <section className="space-y-3">
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                aria-expanded={showArchived}
                className="focus-ring flex min-h-11 cursor-pointer items-center gap-2 rounded-xl text-sm font-bold text-muted transition-colors hover:text-primary"
              >
                {showArchived ? 'Ocultar' : 'Mostrar'} cuentas archivadas ({archived.length})
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform',
                    showArchived && 'rotate-180',
                  )}
                />
              </button>
              {showArchived && (
                <div className="grid animate-fade-in grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {archived.map((a) => {
                    const balance = getAccountBalance(a.id, state0);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => openEdit(a)}
                        className="card focus-ring flex min-w-0 cursor-pointer flex-wrap items-center gap-3 p-4 text-left wrap-anywhere transition-colors hover:border-primary/50"
                      >
                        <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="md" />
                        <span className="min-w-0 grow basis-28">
                          <span className="block text-sm font-extrabold text-text">
                            <span className="sr-only">Editar cuenta </span>
                            {a.name}
                          </span>
                          <span className="text-xs font-semibold text-muted">
                            Archivada · {a.currency}
                          </span>
                        </span>
                        <Money
                          value={balance}
                          currency={a.currency}
                          className="text-sm font-extrabold text-muted tabular-nums"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <AccountModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        account={editing}
      />
    </div>
  );
}

import { Plus, Wallet } from 'lucide-react';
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

  const totalsByCurrency = useMemo(() => totalByCurrency(state0), [state0]);
  const netTotal = useMemo(
    () =>
      state0.accounts
        .filter((a) => !a.archived && a.includeInNetWorth)
        .reduce((sum, a) => sum + toBase(getAccountBalance(a.id, state0), a.currency, state0), 0),
    [state0],
  );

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
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="text-[11.5px] font-bold tracking-wide text-faint uppercase">
            Patrimonio neto
          </div>
          <div className="mt-1 text-[30px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[34px]">
            <Money value={netTotal} currency={base} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(totalsByCurrency)
              .filter(([, value]) => Math.abs(value) > 0.004)
              .map(([code, value]) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11.5px] font-bold text-muted"
                >
                  <span className="text-faint">{code}</span>
                  <Money value={value} currency={code} className="font-extrabold text-text" />
                </span>
              ))}
          </div>
        </div>
        <Button size="lg" onClick={openNew}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Nueva cuenta
        </Button>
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                  className="card focus-ring group relative cursor-pointer p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)] sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <AccountIcon icon={a.icon} color={a.color} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] leading-tight font-extrabold text-text">
                        {a.name}
                      </div>
                      <div className="mt-1 text-[11.5px] font-bold text-faint">
                        {meta.label} · {a.currency}
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                      style={{ backgroundColor: `${a.color}1f`, color: a.color }}
                    >
                      {a.currency}
                    </span>
                  </div>

                  <div className="mt-5">
                    <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
                      Saldo actual
                    </div>
                    <Money
                      value={balance}
                      currency={a.currency}
                      className={cn(
                        'mt-0.5 block truncate text-[26px] leading-tight font-extrabold tracking-[-0.03em]',
                        balance < 0 ? 'text-danger' : 'text-text',
                      )}
                    />
                    <div className="mt-1.5 flex items-center justify-between text-[11.5px] font-semibold text-muted">
                      {a.currency !== base ? (
                        <span>
                          ≈ <Money value={converted} currency={base} />
                        </span>
                      ) : (
                        <span>
                          {a.includeInNetWorth ? 'En tu patrimonio' : 'Fuera del patrimonio'}
                        </span>
                      )}
                      <span className="text-faint">
                        {txCount} movimiento{txCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={openNew}
              className="focus-ring flex min-h-[164px] cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-border bg-surface/40 p-5 text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-[13px] font-extrabold">Agregar cuenta</span>
            </button>
          </div>

          {archived.length > 0 && (
            <section className="space-y-3">
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="cursor-pointer text-[12.5px] font-extrabold text-muted transition-colors hover:text-primary"
              >
                {showArchived ? 'Ocultar' : 'Mostrar'} cuentas archivadas ({archived.length})
              </button>
              {showArchived && (
                <div className="grid animate-fade-in gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {archived.map((a) => {
                    const balance = getAccountBalance(a.id, state0);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => openEdit(a)}
                        className="card focus-ring flex cursor-pointer items-center gap-3.5 p-4 text-left opacity-70 transition-all hover:opacity-100"
                      >
                        <AccountIcon icon={a.icon} color={a.color} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-extrabold text-text">{a.name}</div>
                          <div className="text-[11px] font-semibold text-muted">
                            Archivada · {a.currency}
                          </div>
                        </div>
                        <Money
                          value={balance}
                          currency={a.currency}
                          className="shrink-0 text-[14px] font-extrabold text-muted"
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

import { CalendarClock, Pencil, Plus, Repeat } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmojiBadge } from '../components/AccountIcon';
import { Money } from '../components/Money';
import { RecurringModal } from '../components/RecurringModal';
import { Button } from '../components/ui/Button';
import { Toggle } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { FREQUENCY_LABEL } from '../lib/constants';
import { daysUntil, formatDateShort, toBase } from '../lib/finance';
import { cn } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Recurring } from '../types';

function monthlyEquivalent(frequency: Recurring['frequency']): number {
  switch (frequency) {
    case 'daily':
      return 30;
    case 'weekly':
      return 4.333;
    case 'biweekly':
      return 2;
    case 'monthly':
      return 1;
    case 'yearly':
      return 1 / 12;
  }
}

export default function RecurringPage() {
  const { state, postRecurring, setRecurringActive, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Recurring | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const list = useMemo(() => {
    return state0.recurring.slice().sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.nextDate < b.nextDate ? -1 : a.nextDate > b.nextDate ? 1 : 0;
    });
  }, [state0.recurring]);

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let activeCount = 0;
    let autoCount = 0;
    for (const r of state0.recurring) {
      if (!r.active) continue;
      activeCount++;
      if (r.autoPost) autoCount++;
      const monthly = toBase(r.amount * monthlyEquivalent(r.frequency), r.currency, state0);
      if (r.type === 'income') income += monthly;
      else expense += monthly;
    }
    return { income, expense, net: income - expense, activeCount, autoCount };
  }, [state0]);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (r: Recurring) => {
    setEditing(r);
    setModalOpen(true);
  };

  return (
    <div className="animate-fade-up space-y-5">
      {/* Resumen */}
      <section className="card flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-4 sm:grid-cols-3">
          <div>
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
              Ingresos recurrentes / mes
            </div>
            <div className="mt-1 text-[22px] leading-none font-extrabold tracking-tight text-text">
              <Money value={summary.income} currency={base} />
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
              Gastos recurrentes / mes
            </div>
            <div className="mt-1 text-[22px] leading-none font-extrabold tracking-tight text-text">
              <Money value={summary.expense} currency={base} />
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wide text-faint uppercase">
              Balance mensual
            </div>
            <div
              className={cn(
                'mt-1 text-[22px] leading-none font-extrabold tracking-tight',
                summary.net >= 0 ? 'text-primary' : 'text-danger',
              )}
            >
              <Money value={summary.net} currency={base} signed />
            </div>
          </div>
          <div className="text-[11.5px] font-semibold text-muted sm:col-span-3">
            {summary.activeCount} recurrente{summary.activeCount === 1 ? '' : 's'} activo
            {summary.activeCount === 1 ? '' : 's'} · {summary.autoCount} automático
            {summary.autoCount === 1 ? '' : 's'} · Montos aproximados convertidos a {base}
          </div>
        </div>
        <Button size="lg" onClick={openNew}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Nuevo recurrente
        </Button>
      </section>

      {list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Repeat className="h-6 w-6" />}
            title="Sin movimientos recurrentes"
            description="Registra aquí tu sueldo, alquiler, internet, streaming o cualquier pago que se repita. Marea puede registrarlo automáticamente cuando llega la fecha."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Crear recurrente
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => {
            const cat = state0.categories.find((c) => c.id === r.categoryId);
            const acc = state0.accounts.find((a) => a.id === r.accountId);
            const diff = daysUntil(r.nextDate);
            const due = diff <= 0;
            const isIncome = r.type === 'income';
            return (
              <article
                key={r.id}
                className={cn(
                  'card flex flex-col p-4 transition-opacity sm:p-5',
                  !r.active && 'opacity-65',
                )}
              >
                <div className="flex items-start gap-3">
                  <EmojiBadge
                    emoji={cat?.emoji ?? (isIncome ? '💰' : '🔁')}
                    color={cat?.color ?? '#64748B'}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[15px] leading-tight font-extrabold text-text">
                        {r.name}
                      </h3>
                      {!r.active && (
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-extrabold text-muted">
                          Pausado
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11.5px] font-semibold text-muted">
                      {cat?.name ?? 'Sin categoría'} · {acc?.name ?? 'Cuenta'}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <Toggle
                      checked={r.active}
                      onChange={(v) => {
                        setRecurringActive(r.id, v);
                        toast(v ? `"${r.name}" activado.` : `"${r.name}" pausado.`, 'info');
                      }}
                      label={r.active ? `Pausar ${r.name}` : `Activar ${r.name}`}
                      hideText
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <Money
                      value={isIncome ? r.amount : -r.amount}
                      currency={r.currency}
                      signed={isIncome}
                      className={cn(
                        'block text-[24px] leading-none font-extrabold tracking-tight',
                        isIncome ? 'text-primary' : 'text-text',
                      )}
                    />
                    <div className="mt-1.5 text-[11.5px] font-semibold text-muted">
                      {FREQUENCY_LABEL[r.frequency]} · {r.autoPost ? 'Automático' : 'Manual'}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[10.5px] font-extrabold',
                      isIncome ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted',
                    )}
                  >
                    {isIncome ? 'Ingreso' : 'Gasto'}
                  </span>
                </div>

                <div
                  className={cn(
                    'mt-4 flex items-center gap-1.5 rounded-2xl border px-3 py-2.5 text-[11.5px] font-bold',
                    r.active && diff < 0
                      ? 'border-danger/20 bg-danger-soft text-danger'
                      : r.active && diff === 0
                        ? 'border-amber/20 bg-amber-soft text-amber'
                        : 'border-border bg-surface-2 text-muted',
                  )}
                >
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  {!r.active ? (
                    <>Próximo: {formatDateShort(r.nextDate)} (pausado)</>
                  ) : diff < 0 ? (
                    <>
                      Vencido hace {Math.abs(diff)} día{Math.abs(diff) === 1 ? '' : 's'} ·{' '}
                      {formatDateShort(r.nextDate)}
                    </>
                  ) : diff === 0 ? (
                    <>Vence hoy · {formatDateShort(r.nextDate)}</>
                  ) : diff === 1 ? (
                    <>Mañana · {formatDateShort(r.nextDate)}</>
                  ) : (
                    <>
                      Próximo: {formatDateShort(r.nextDate)} · en {diff} días
                    </>
                  )}
                </div>

                {r.note && (
                  <p className="mt-3 line-clamp-2 text-[11.5px] leading-relaxed font-medium text-muted">
                    “{r.note}”
                  </p>
                )}

                <div className="mt-4 flex gap-2">
                  {due && r.active && (
                    <Button variant="soft" className="flex-1" onClick={() => postRecurring(r.id)}>
                      Registrar ahora
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    className={due && r.active ? '' : 'flex-1'}
                    onClick={() => openEdit(r)}
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface/60 px-4 py-3 text-[12px] leading-relaxed font-medium text-muted">
        <span className="text-base leading-none">💡</span>
        <p>
          Los recurrentes automáticos se registran solos al abrir Marea si su fecha ya llegó,
          incluso si pasaron varios días. Los manuales te aparecen como recordatorio en la
          campanita.
        </p>
      </div>

      <RecurringModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        recurring={editing}
      />
    </div>
  );
}

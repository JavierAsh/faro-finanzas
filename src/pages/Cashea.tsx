import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CasheaLogo } from '../components/CasheaLogo';
import {
  CasheaPaymentModal,
  CasheaPurchaseModal,
  CasheaSettingsModal,
} from '../components/CasheaModals';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar, Segmented } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import {
  type CasheaUpcomingItem,
  casheaNextInstallment,
  casheaPurchaseFinanced,
  casheaPurchasePaidInstallments,
  casheaPurchaseRemaining,
  casheaSummary,
  isCasheaInstallmentOverdue,
  isCasheaPurchaseCompleted,
} from '../lib/cashea';
import { daysUntil, formatDateShort, formatDayLabel } from '../lib/finance';
import { cn, formatMoney, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { CasheaPurchase } from '../types';

type CasheaTab = 'active' | 'schedule' | 'completed';

export default function Cashea() {
  const { state, unpayCasheaInstallment, toast } = useApp();
  const [tab, setTab] = useState<CasheaTab>('active');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<CasheaPurchase | null>(null);
  const [payingPurchase, setPayingPurchase] = useState<CasheaPurchase | null>(null);
  const [payingInstallmentId, setPayingInstallmentId] = useState<string | undefined>(undefined);

  const state0 = state!;
  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;
  const hidden = state0.settings.hideBalances;
  const purchases = state0.cashea?.purchases ?? [];

  const summary = useMemo(
    () => casheaSummary(state0.cashea, currencies, base),
    [state0.cashea, currencies, base],
  );

  const activePurchases = useMemo(
    () =>
      purchases
        .filter((p) => !isCasheaPurchaseCompleted(p))
        .slice()
        .sort((a, b) => {
          const aNext = casheaNextInstallment(a)?.dueDate ?? '9999-12-31';
          const bNext = casheaNextInstallment(b)?.dueDate ?? '9999-12-31';
          return aNext < bNext ? -1 : aNext > bNext ? 1 : 0;
        }),
    [purchases],
  );

  const completedPurchases = useMemo(
    () =>
      purchases
        .filter((p) => isCasheaPurchaseCompleted(p))
        .slice()
        .sort((a, b) => (a.purchaseDate < b.purchaseDate ? 1 : -1)),
    [purchases],
  );

  const upcomingGroups = useMemo(() => {
    const map = new Map<string, { items: CasheaUpcomingItem[]; totalUsd: number }>();
    for (const item of summary.upcoming) {
      const key = item.installment.dueDate;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        existing.totalUsd = roundTo(existing.totalUsd + item.amountUsd, 2);
      } else {
        map.set(key, { items: [item], totalUsd: item.amountUsd });
      }
    }
    return Array.from(map.entries());
  }, [summary.upcoming]);

  const openNewPurchase = () => {
    setEditingPurchase(null);
    setPurchaseModalOpen(true);
  };

  const openEditPurchase = (p: CasheaPurchase) => {
    setEditingPurchase(p);
    setPurchaseModalOpen(true);
  };

  const openPay = (p: CasheaPurchase, installmentId?: string) => {
    setPayingPurchase(p);
    setPayingInstallmentId(installmentId);
  };

  const nextDue = summary.nextDue;
  const nextDueSubtitle = nextDue
    ? `${nextDue.purchase.store} · ${
        nextDue.diff < 0
          ? `vencida hace ${Math.abs(nextDue.diff)} día${Math.abs(nextDue.diff) === 1 ? '' : 's'}`
          : nextDue.diff === 0
            ? 'vence hoy'
            : `en ${nextDue.diff} día${nextDue.diff === 1 ? '' : 's'} (${formatDateShort(nextDue.installment.dueDate)})`
      }`
    : 'Sin cuotas pendientes';

  return (
    <div className="@container animate-fade-up space-y-5">
      <div
        data-tour="tour-cashea-tabs"
        className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between"
      >
        <Segmented<CasheaTab>
          value={tab}
          onChange={setTab}
          className="border border-border @xl:max-w-md"
          options={[
            { value: 'active', label: `Activas (${activePurchases.length})` },
            { value: 'schedule', label: `Calendario (${summary.upcoming.length})` },
            { value: 'completed', label: `Pagadas (${completedPurchases.length})` },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="lg" onClick={() => setSettingsOpen(true)}>
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            {summary.creditLimit > 0 ? 'Ajustar línea' : 'Configurar línea'}
          </Button>
          <Button size="lg" onClick={openNewPurchase}>
            <Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />
            Nueva compra
          </Button>
        </div>
      </div>

      {/* Resumen */}
      <dl
        data-tour="tour-cashea-summary"
        aria-label="Resumen de Cashea"
        className="card grid grid-cols-1 divide-y divide-border py-4 @lg:grid-cols-3 @lg:divide-x @lg:divide-y-0 @lg:py-5"
      >
        <div className="px-5 py-2 @lg:py-0">
          <dt className="flex items-center gap-2 text-xs font-bold text-muted">
            <CasheaLogo size="sm" />
            Por pagar en Cashea
          </dt>
          <dd className="mt-1.5 text-2xl font-extrabold tracking-tight text-text tabular-nums">
            <Money value={summary.totalPendingBase} currency={base} />
          </dd>
          <dd className="mt-1 text-xs font-semibold text-muted">
            {summary.activeCount} {summary.activeCount === 1 ? 'compra activa' : 'compras activas'}
            {summary.overdueCount > 0 && ` · ${summary.overdueCount} vencida(s)`}
          </dd>
        </div>

        <div className="px-5 py-3 @lg:py-0">
          <dt className="flex items-center gap-2 text-xs font-bold text-muted">
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-xl',
                nextDue && nextDue.diff < 0
                  ? 'bg-danger-soft text-danger'
                  : nextDue
                    ? 'bg-amber-soft text-amber'
                    : 'bg-positive-soft text-positive',
              )}
            >
              {nextDue && nextDue.diff < 0 ? (
                <CircleAlert className="size-4" aria-hidden="true" />
              ) : nextDue ? (
                <Clock3 className="size-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              )}
            </span>
            Próxima cuota
          </dt>
          <dd className="mt-1.5 text-2xl font-extrabold tracking-tight text-text tabular-nums">
            {nextDue ? (
              <Money value={nextDue.installment.amount} currency={nextDue.purchase.currency} />
            ) : (
              'Al día'
            )}
          </dd>
          <dd
            className={cn(
              'mt-1 text-xs font-semibold',
              nextDue && nextDue.diff < 0 ? 'text-danger' : 'text-muted',
            )}
          >
            {nextDueSubtitle}
          </dd>
        </div>

        <div className="px-5 py-3 @lg:py-0">
          <dt className="flex items-center justify-between gap-2 text-xs font-bold text-muted">
            <span className="flex items-center gap-2">
              <CasheaLogo size="sm" />
              Línea disponible
            </span>
            {summary.level && (
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-extrabold text-text">
                {summary.level}
              </span>
            )}
          </dt>
          {summary.creditLimit > 0 ? (
            <>
              <dd className="mt-1.5 text-2xl font-extrabold tracking-tight text-text tabular-nums">
                <Money value={summary.availableUsd} currency="USD" />
              </dd>
              <dd className="mt-1.5 space-y-1">
                <ProgressBar
                  label="Uso de línea Cashea"
                  value={summary.usagePct}
                  color={summary.usagePct >= 85 ? 'var(--amber)' : 'var(--primary)'}
                  height={6}
                />
                <div className="flex justify-between text-[11px] font-semibold text-muted">
                  <span>
                    En uso: <Money value={summary.inUseUsd} currency="USD" />
                  </span>
                  <span>
                    Límite: <Money value={summary.creditLimit} currency="USD" />
                  </span>
                </div>
              </dd>
            </>
          ) : (
            <>
              <dd className="mt-1.5 text-lg font-extrabold text-muted">Sin configurar</dd>
              <dd className="mt-1">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="cursor-pointer text-xs font-extrabold text-primary hover:underline"
                >
                  Indica tu línea de compra →
                </button>
              </dd>
            </>
          )}
        </div>
      </dl>

      {/* Contenido por pestaña */}
      {tab === 'schedule' ? (
        upcomingGroups.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<CalendarDays className="size-6" />}
              title="No tienes cuotas pendientes"
              description="Cuando registres compras en Cashea verás aquí las fechas exactas de cada quincena."
              action={
                <Button onClick={openNewPurchase}>
                  <Plus className="size-4" aria-hidden="true" />
                  Nueva compra en Cashea
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {upcomingGroups.map(([dateStr, group]) => {
              const diff = daysUntil(dateStr);
              const overdue = diff < 0;
              return (
                <section key={dateStr} className="card p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex size-9 items-center justify-center rounded-xl',
                          overdue
                            ? 'bg-danger-soft text-danger'
                            : diff <= 3
                              ? 'bg-amber-soft text-amber'
                              : 'bg-primary-soft text-primary',
                        )}
                      >
                        <CalendarDays className="size-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2 className="text-sm font-extrabold text-text first-letter:uppercase">
                          {formatDayLabel(dateStr)} · {formatDateShort(dateStr)}
                        </h2>
                        <p
                          className={cn(
                            'text-xs font-semibold',
                            overdue ? 'text-danger' : 'text-muted',
                          )}
                        >
                          {overdue
                            ? `Vencida hace ${Math.abs(diff)} día${Math.abs(diff) === 1 ? '' : 's'}`
                            : diff === 0
                              ? 'Toca pagar hoy'
                              : `En ${diff} día${diff === 1 ? '' : 's'}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-bold text-muted uppercase">
                        Total de la fecha
                      </div>
                      <Money
                        value={group.totalUsd}
                        currency="USD"
                        className="text-base font-extrabold text-text tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="divide-y divide-border/60">
                    {group.items.map(({ purchase, installment }) => (
                      <div
                        key={installment.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-extrabold text-text">
                              {purchase.store}
                            </span>
                            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted">
                              Cuota {installment.number}/{purchase.installmentCount}
                            </span>
                          </div>
                          {purchase.description && (
                            <p className="mt-0.5 truncate text-xs font-medium text-muted">
                              {purchase.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Money
                            value={installment.amount}
                            currency={purchase.currency}
                            className="text-sm font-extrabold text-text tabular-nums"
                          />
                          <Button
                            size="sm"
                            variant="soft"
                            onClick={() => openPay(purchase, installment.id)}
                          >
                            Pagar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : (
        (() => {
          const list = tab === 'active' ? activePurchases : completedPurchases;
          if (list.length === 0) {
            return (
              <div className="card">
                <EmptyState
                  icon={<CalendarClock className="size-6" />}
                  title={
                    tab === 'active'
                      ? 'No tienes compras activas en Cashea'
                      : 'Aún no hay compras completadas'
                  }
                  description={
                    tab === 'active'
                      ? 'Registra tu compra con la inicial y Marea calculará tus cuotas cada 14 días automáticamente.'
                      : 'Cuando termines de pagar todas las cuotas de una compra aparecerá aquí como historial.'
                  }
                  action={
                    tab === 'active' ? (
                      <Button onClick={openNewPurchase}>
                        <Plus className="size-4" aria-hidden="true" />
                        Registrar compra
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            );
          }

          return (
            <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
              {list.map((p) => {
                const financed = casheaPurchaseFinanced(p);
                const paidInst = casheaPurchasePaidInstallments(p);
                const remaining = casheaPurchaseRemaining(p);
                const completed = isCasheaPurchaseCompleted(p);
                const paidCount = p.installments.filter((i) => i.paid).length;
                const pct = financed > 0 ? Math.min(100, (paidInst / financed) * 100) : 100;
                const next = casheaNextInstallment(p);

                return (
                  <article key={p.id} className="card flex flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <CasheaLogo size="sm" className="mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate text-base font-extrabold text-text">
                                {p.store}
                              </h2>
                              <span
                                className={cn(
                                  'rounded-full px-2 py-0.5 text-[10.5px] font-extrabold',
                                  completed
                                    ? 'bg-positive-soft text-positive'
                                    : 'bg-primary-soft text-primary',
                                )}
                              >
                                {completed ? 'Pagada' : `${paidCount}/${p.installmentCount} cuotas`}
                              </span>
                            </div>
                            {p.description && (
                              <p className="mt-0.5 truncate text-xs font-medium text-muted">
                                {p.description}
                              </p>
                            )}
                            <p className="mt-1 text-[11.5px] font-semibold text-faint">
                              Compra el {formatDateShort(p.purchaseDate)} · Inicial{' '}
                              {hidden
                                ? '••••••'
                                : formatMoney(p.initialAmount, p.currency, currencies)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] font-bold text-muted">
                            {completed ? 'Total' : 'Falta por pagar'}
                          </div>
                          <Money
                            value={completed ? p.totalAmount : remaining}
                            currency={p.currency}
                            className={cn(
                              'text-lg font-extrabold tabular-nums',
                              completed ? 'text-positive' : 'text-text',
                            )}
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <ProgressBar
                          label={`Progreso de cuotas en ${p.store}`}
                          value={pct}
                          color={completed ? 'var(--positive)' : 'var(--primary)'}
                          height={7}
                        />
                      </div>

                      <div className="mt-3.5 space-y-1.5">
                        {p.installments.map((inst) => {
                          const overdue = isCasheaInstallmentOverdue(inst);
                          return (
                            <div
                              key={inst.id}
                              className={cn(
                                'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs',
                                inst.paid
                                  ? 'border-positive/25 bg-positive-soft/45'
                                  : overdue
                                    ? 'border-danger/30 bg-danger-soft/50'
                                    : 'border-border bg-surface-2/70',
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className={cn(
                                    'flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold',
                                    inst.paid
                                      ? 'bg-positive text-white dark:text-bg'
                                      : overdue
                                        ? 'bg-danger text-white dark:text-bg'
                                        : 'bg-surface text-text border border-border',
                                  )}
                                >
                                  {inst.number}
                                </span>
                                <div className="min-w-0">
                                  <span className="font-bold text-text">
                                    {inst.paid
                                      ? `Pagada el ${formatDateShort(inst.paidDate ?? inst.dueDate)}`
                                      : `Vence ${formatDateShort(inst.dueDate)}`}
                                  </span>
                                  {!inst.paid && overdue && (
                                    <span className="ml-1.5 font-extrabold text-danger">
                                      (Vencida)
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Money
                                  value={inst.amount}
                                  currency={p.currency}
                                  className="font-extrabold text-text tabular-nums"
                                />
                                {inst.paid ? (
                                  <button
                                    type="button"
                                    title="Marcar como pendiente"
                                    aria-label={`Desmarcar cuota ${inst.number}`}
                                    onClick={() => {
                                      unpayCasheaInstallment(p.id, inst.id);
                                      toast(`Cuota ${inst.number} marcada como pendiente.`, 'info');
                                    }}
                                    className="focus-ring flex size-10 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface hover:text-text sm:size-8 sm:rounded-lg"
                                  >
                                    <RotateCcw className="size-4 sm:size-3.5" aria-hidden="true" />
                                  </button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="soft"
                                    className="px-3 text-xs sm:h-8 sm:min-h-0"
                                    onClick={() => openPay(p, inst.id)}
                                  >
                                    Pagar
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditPurchase(p)}
                        aria-label={`Editar compra en ${p.store}`}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Editar
                      </Button>
                      {!completed && next && (
                        <Button size="sm" onClick={() => openPay(p, next.id)}>
                          Pagar cuota {next.number}
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          );
        })()
      )}

      <CasheaSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CasheaPurchaseModal
        open={purchaseModalOpen}
        onClose={() => setPurchaseModalOpen(false)}
        purchase={editingPurchase}
      />
      <CasheaPaymentModal
        open={Boolean(payingPurchase)}
        onClose={() => {
          setPayingPurchase(null);
          setPayingInstallmentId(undefined);
        }}
        purchase={payingPurchase}
        initialInstallmentId={payingInstallmentId}
      />
    </div>
  );
}

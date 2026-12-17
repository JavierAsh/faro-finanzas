import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  Pencil,
  Plus,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar, Segmented } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import { WarrantyModal } from '../components/WarrantyModal';
import { formatDateShort, warrantyDaysRemaining } from '../lib/finance';
import { cn } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Warranty } from '../types';

type WarrantyTab = 'active' | 'expiring' | 'expired';

export default function Warranties() {
  const { state } = useApp();
  const [tab, setTab] = useState<WarrantyTab>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Warranty | null>(null);

  const state0 = state!;
  const warranties = state0.warranties ?? [];

  const categorized = useMemo(() => {
    const active: Array<{ w: Warranty; diff: number }> = [];
    const expiring: Array<{ w: Warranty; diff: number }> = [];
    const expired: Array<{ w: Warranty; diff: number }> = [];

    for (const w of warranties) {
      const diff = warrantyDaysRemaining(w);
      if (diff < 0) {
        expired.push({ w, diff });
      } else {
        active.push({ w, diff });
        if (diff <= 30) expiring.push({ w, diff });
      }
    }

    active.sort((a, b) => a.diff - b.diff);
    expiring.sort((a, b) => a.diff - b.diff);
    expired.sort((a, b) => b.diff - a.diff);

    return { active, expiring, expired };
  }, [warranties]);

  const visible =
    tab === 'active'
      ? categorized.active
      : tab === 'expiring'
        ? categorized.expiring
        : categorized.expired;

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (w: Warranty) => {
    setEditing(w);
    setModalOpen(true);
  };

  return (
    <div className="@container animate-fade-up space-y-5">
      <div
        data-tour="tour-warranties-tabs"
        className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between"
      >
        <Segmented<WarrantyTab>
          value={tab}
          onChange={setTab}
          className="border border-border @xl:max-w-md"
          options={[
            { value: 'active', label: `Vigentes (${categorized.active.length})` },
            { value: 'expiring', label: `Por vencer (${categorized.expiring.length})` },
            { value: 'expired', label: `Vencidas (${categorized.expired.length})` },
          ]}
        />
        <Button size="lg" onClick={openNew}>
          <Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />
          Nueva garantía
        </Button>
      </div>

      <dl
        data-tour="tour-warranties-summary"
        aria-label="Resumen de garantías"
        className="card grid grid-cols-1 divide-y divide-border py-4 @lg:grid-cols-3 @lg:divide-x @lg:divide-y-0 @lg:py-5"
      >
        <div className="px-5 py-2 @lg:py-0">
          <dt className="flex items-center gap-2 text-xs font-bold text-muted">
            <span className="flex size-8 items-center justify-center rounded-xl bg-positive-soft text-positive">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
            Garantías vigentes
          </dt>
          <dd className="mt-1.5 text-2xl font-extrabold text-text tabular-nums">
            {categorized.active.length}
          </dd>
          <dd className="mt-1 text-xs font-semibold text-muted">Productos aún cubiertos</dd>
        </div>

        <div className="px-5 py-3 @lg:py-0">
          <dt className="flex items-center gap-2 text-xs font-bold text-muted">
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-soft text-amber">
              <Clock3 className="size-4" aria-hidden="true" />
            </span>
            Vencen en 30 días
          </dt>
          <dd className="mt-1.5 text-2xl font-extrabold text-text tabular-nums">
            {categorized.expiring.length}
          </dd>
          <dd className="mt-1 text-xs font-semibold text-muted">
            {categorized.expiring.length > 0
              ? 'Revisa antes de que expiren'
              : 'Sin vencimientos cercanos'}
          </dd>
        </div>

        <div className="px-5 py-3 @lg:py-0">
          <dt className="flex items-center gap-2 text-xs font-bold text-muted">
            <span className="flex size-8 items-center justify-center rounded-xl bg-surface-2 text-muted">
              <CircleAlert className="size-4" aria-hidden="true" />
            </span>
            Vencidas
          </dt>
          <dd className="mt-1.5 text-2xl font-extrabold text-text tabular-nums">
            {categorized.expired.length}
          </dd>
          <dd className="mt-1 text-xs font-semibold text-muted">Historial guardado</dd>
        </div>
      </dl>

      {visible.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<ShieldCheck className="size-6" />}
            title={
              tab === 'active'
                ? 'Sin garantías registradas'
                : tab === 'expiring'
                  ? 'Ninguna garantía vence pronto'
                  : 'No hay garantías vencidas'
            }
            description={
              tab === 'active'
                ? 'Activa la garantía al registrar un egreso o agrégala aquí para no perder la cobertura de tus compras.'
                : 'Cuando una garantía esté a 30 días o menos de expirar aparecerá en esta vista.'
            }
            action={
              tab === 'active' ? (
                <Button onClick={openNew}>
                  <Plus className="size-4" aria-hidden="true" />
                  Registrar garantía
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {visible.map(({ w, diff }) => {
            const expired = diff < 0;
            const soon = !expired && diff <= 30;
            const totalDays = Math.max(
              1,
              Math.round(
                (new Date(w.expiresAt).getTime() - new Date(w.purchaseDate).getTime()) / 86400000,
              ),
            );
            const remainingPct = expired
              ? 0
              : Math.min(100, Math.max(4, Math.round((diff / totalDays) * 100)));

            return (
              <article key={w.id} className="card flex flex-col justify-between p-4 sm:p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-extrabold text-text">{w.product}</h2>
                      {w.store && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-muted">
                          <Store className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{w.store}</span>
                        </p>
                      )}
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold',
                        expired
                          ? 'bg-danger-soft text-danger'
                          : soon
                            ? 'bg-amber-soft text-amber'
                            : 'bg-positive-soft text-positive',
                      )}
                    >
                      {expired ? (
                        <CircleAlert className="size-3" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                      )}
                      {expired
                        ? `Venció hace ${Math.abs(diff)} d`
                        : diff === 0
                          ? 'Vence hoy'
                          : `Quedan ${diff} d`}
                    </span>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11.5px] font-semibold text-muted">
                      <span>Compra: {formatDateShort(w.purchaseDate)}</span>
                      <span>Vence: {formatDateShort(w.expiresAt)}</span>
                    </div>
                    <ProgressBar
                      label={`Tiempo restante de garantía de ${w.product}`}
                      value={remainingPct}
                      color={expired ? 'var(--danger)' : soon ? 'var(--amber)' : 'var(--positive)'}
                      height={7}
                    />
                  </div>

                  {(w.serialOrInvoice || w.amount || w.notes) && (
                    <div className="space-y-1 rounded-xl border border-border/70 bg-surface-2 px-3 py-2.5 text-xs">
                      {w.serialOrInvoice && (
                        <div className="flex items-center gap-1.5 font-semibold text-text">
                          <FileText className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
                          <span className="truncate">{w.serialOrInvoice}</span>
                        </div>
                      )}
                      {w.amount && w.currency && (
                        <div className="flex items-center gap-1.5 font-semibold text-muted">
                          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>Valor:</span>
                          <Money
                            value={w.amount}
                            currency={w.currency}
                            className="font-extrabold text-text"
                          />
                        </div>
                      )}
                      {w.notes && <p className="text-[11.5px] font-medium text-muted">{w.notes}</p>}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex justify-end border-t border-border/70 pt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openEdit(w)}
                    aria-label={`Editar garantía de ${w.product}`}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Editar
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <WarrantyModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        warranty={editing}
      />
    </div>
  );
}

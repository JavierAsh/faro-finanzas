import { CalendarDays, Minus, Pencil, Plus, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmojiBadge } from '../components/AccountIcon';
import { GoalContributionModal, GoalModal } from '../components/GoalModals';
import { Money } from '../components/Money';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/Controls';
import { EmptyState } from '../components/ui/Feedback';
import {
  daysUntil,
  formatDateShort,
  formatDayLabel,
  goalProgress,
  goalSaved,
  toBase,
} from '../lib/finance';
import { cn, colorAlpha, formatMoney } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Goal } from '../types';

export default function Goals() {
  const { state } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [contribOpen, setContribOpen] = useState(false);
  const [contribMode, setContribMode] = useState<'add' | 'withdraw'>('add');
  const [contribGoal, setContribGoal] = useState<Goal | null>(null);

  const state0 = state!;
  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setGoalModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const totals = useMemo(() => {
    let saved = 0;
    let target = 0;
    for (const g of state0.goals) {
      saved += toBase(goalSaved(g), g.currency, state0);
      target += toBase(g.target, g.currency, state0);
    }
    return { saved, target, pct: target > 0 ? (saved / target) * 100 : 0 };
  }, [state0]);

  const openNew = () => {
    setEditing(null);
    setGoalModalOpen(true);
  };
  const openEdit = (g: Goal) => {
    setEditing(g);
    setGoalModalOpen(true);
  };
  const openContribution = (g: Goal, mode: 'add' | 'withdraw') => {
    setContribGoal(g);
    setContribMode(mode);
    setContribOpen(true);
  };

  return (
    <div className="animate-fade-up space-y-5">
      {/* Resumen */}
      <section className="card flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex-1">
          <div className="text-[11.5px] font-bold tracking-wide text-faint uppercase">
            Ahorrado en tus metas
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[30px] leading-none font-extrabold tracking-[-0.03em] text-text sm:text-[34px]">
              <Money value={totals.saved} currency={base} />
            </span>
            <span className="text-[13px] font-semibold text-muted">
              de <Money value={totals.target} currency={base} />
            </span>
          </div>
          {state0.goals.length > 0 && (
            <div className="mt-3 max-w-md">
              <ProgressBar value={totals.pct} height={8} color="var(--primary)" />
              <div className="mt-1.5 text-[11.5px] font-bold text-muted">
                {Math.round(totals.pct)}% de todas tus metas
              </div>
            </div>
          )}
        </div>
        <Button size="lg" onClick={openNew}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          Nueva meta
        </Button>
      </section>

      {state0.goals.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Target className="h-6 w-6" />}
            title="¿Qué quieres lograr?"
            description="Crea una meta de ahorro, define cuánto necesitas y ve registrando tus abonos. Marea te muestra cuánto te falta y cuánto tiempo queda."
            action={
              <Button onClick={openNew}>
                <Plus className="h-4 w-4" /> Crear mi primera meta
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {state0.goals.map((g) => {
            const saved = goalSaved(g);
            const pct = goalProgress(g);
            const remaining = Math.max(0, g.target - saved);
            const done = saved >= g.target - 0.005;
            const sortedContribs = [...g.contributions].sort((a, b) => (a.date < b.date ? 1 : -1));
            const lastContrib = sortedContribs[0];
            let deadlineChip: { text: string; tone: 'muted' | 'warn' | 'danger' } | null = null;
            if (g.deadline) {
              const diff = daysUntil(g.deadline);
              if (diff < 0 && !done) {
                deadlineChip = {
                  text: `Vencida hace ${Math.abs(diff)} día${Math.abs(diff) === 1 ? '' : 's'}`,
                  tone: 'danger',
                };
              } else if (diff === 0) {
                deadlineChip = { text: 'Vence hoy', tone: 'warn' };
              } else if (diff <= 30 && !done) {
                deadlineChip = { text: `Faltan ${diff} día${diff === 1 ? '' : 's'}`, tone: 'warn' };
              } else {
                deadlineChip = { text: formatDateShort(g.deadline), tone: 'muted' };
              }
            }

            return (
              <article
                key={g.id}
                className="card relative flex flex-col overflow-hidden p-4 sm:p-5"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-70"
                  style={{
                    background: `linear-gradient(180deg, ${colorAlpha(g.color, 0.14)} 0%, transparent 100%)`,
                  }}
                />
                <div className="relative flex items-start gap-3">
                  <EmojiBadge emoji={g.emoji} color={g.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] leading-tight font-extrabold text-text">
                      {g.name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold text-muted">
                      {g.deadline && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1',
                            deadlineChip?.tone === 'danger' && 'text-danger',
                            deadlineChip?.tone === 'warn' && 'text-amber',
                          )}
                        >
                          <CalendarDays className="h-3.5 w-3.5" />
                          {deadlineChip?.text}
                        </span>
                      )}
                      {done && (
                        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10.5px] font-extrabold text-primary">
                          Meta cumplida 🎉
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(g)}
                    aria-label={`Editar meta ${g.name}`}
                    className="focus-ring relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                <div className="relative mt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <Money
                      value={saved}
                      currency={g.currency}
                      className="text-[24px] leading-none font-extrabold tracking-tight text-text"
                    />
                    <span className="text-[12px] font-bold text-muted">
                      de <Money value={g.target} currency={g.currency} />
                    </span>
                  </div>
                  <div className="mt-3">
                    <ProgressBar value={pct} color={done ? 'var(--primary)' : g.color} height={9} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[12px] font-bold">
                    <span style={{ color: done ? 'var(--primary)' : g.color }}>
                      {Math.round(pct)}% completado
                    </span>
                    <span className="text-muted">
                      {done ? (
                        '¡Lo lograste!'
                      ) : (
                        <>
                          Faltan <Money value={remaining} currency={g.currency} />
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {lastContrib && (
                  <div className="relative mt-4 rounded-2xl border border-border bg-surface-2 px-3 py-2.5 text-[11.5px] font-semibold text-muted">
                    <span className="font-bold text-text">
                      {lastContrib.amount >= 0 ? 'Último abono:' : 'Último retiro:'}
                    </span>{' '}
                    {formatMoney(Math.abs(lastContrib.amount), g.currency, currencies)} ·{' '}
                    {formatDayLabel(lastContrib.date)}
                    {lastContrib.note ? ` · ${lastContrib.note}` : ''}
                    {g.contributions.length > 1 && (
                      <span className="text-faint">
                        {' '}
                        · {g.contributions.length} movimiento
                        {g.contributions.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                )}

                <div className="relative mt-4 flex gap-2">
                  <Button
                    variant="soft"
                    className="flex-1"
                    onClick={() => openContribution(g, 'add')}
                  >
                    <Plus className="h-4 w-4" />
                    {done ? 'Seguir ahorrando' : 'Abonar'}
                  </Button>
                  {saved > 0 && (
                    <Button
                      variant="secondary"
                      size="icon"
                      aria-label="Retirar de la meta"
                      title="Retirar"
                      onClick={() => openContribution(g, 'withdraw')}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <GoalModal
        open={goalModalOpen}
        onClose={() => {
          setGoalModalOpen(false);
          setEditing(null);
        }}
        goal={editing}
      />
      <GoalContributionModal
        open={contribOpen}
        onClose={() => {
          setContribOpen(false);
          setContribGoal(null);
        }}
        goal={contribGoal}
        mode={contribMode}
      />
    </div>
  );
}

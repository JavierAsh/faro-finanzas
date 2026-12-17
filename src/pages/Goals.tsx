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
import { cn } from '../lib/utils';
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
    <div className="@container animate-fade-up space-y-5">
      {/* Resumen */}
      <section
        data-tour="tour-goals-summary"
        aria-labelledby="goals-summary"
        className="card flex flex-col gap-5 p-5 @xl:flex-row @xl:items-center @xl:p-6"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:gap-6">
          <div className="min-w-0 flex-1">
            <h2 id="goals-summary" className="text-sm font-bold text-muted">
              Ahorrado en tus metas
            </h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 wrap-anywhere tabular-nums">
              <Money
                value={totals.saved}
                currency={base}
                className="text-3xl leading-tight font-extrabold tracking-tight text-text"
              />
              <span className="text-sm font-semibold text-muted">
                de <Money value={totals.target} currency={base} />
              </span>
            </div>
          </div>
          {state0.goals.length > 0 && (
            <div className="min-w-0 @3xl:flex-1 @3xl:pr-4">
              <div className="mb-2 flex justify-between gap-2 text-sm font-bold text-muted">
                Progreso total
                <span className="text-primary tabular-nums">{Math.round(totals.pct)}%</span>
              </div>
              <ProgressBar label="Progreso total de tus metas" value={totals.pct} />
            </div>
          )}
        </div>
        <Button size="lg" onClick={openNew}>
          <Plus aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} />
          Nueva meta
        </Button>
      </section>

      {state0.goals.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Target aria-hidden="true" className="h-6 w-6" />}
            title="¿Qué quieres lograr?"
            description="Define cuánto quieres ahorrar y registra tus abonos para ver cuánto te falta."
            action={
              <Button onClick={openNew}>
                <Plus aria-hidden="true" className="h-4 w-4" /> Crear mi primera meta
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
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
              } else if (diff === 0 && !done) {
                deadlineChip = { text: 'Vence hoy', tone: 'warn' };
              } else if (diff <= 30 && !done) {
                deadlineChip = {
                  text: diff === 1 ? 'Vence mañana' : `Vence en ${diff} días`,
                  tone: 'warn',
                };
              } else {
                deadlineChip = { text: formatDateShort(g.deadline), tone: 'muted' };
              }
            }

            return (
              <article
                key={g.id}
                aria-labelledby={`goal-${g.id}`}
                className="card flex min-w-0 flex-col gap-5 p-4 wrap-anywhere sm:p-5"
              >
                <div className="flex items-center gap-3">
                  <EmojiBadge emoji={g.emoji} color={g.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`goal-${g.id}`}
                      className="text-base leading-tight font-extrabold tracking-tight text-text"
                    >
                      {g.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted">
                      {deadlineChip && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1',
                            deadlineChip.tone === 'danger' && 'text-danger',
                            deadlineChip.tone === 'warn' && 'text-amber',
                          )}
                        >
                          <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                          {deadlineChip.text}
                        </span>
                      )}
                      {!deadlineChip && !done && 'Sin fecha límite'}
                      {done && (
                        <span className="rounded-full bg-positive-soft px-2 py-1 font-bold text-positive">
                          Meta cumplida
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(g)}
                    aria-label={`Editar meta ${g.name}`}
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>

                <div className="tabular-nums">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <Money
                      value={saved}
                      currency={g.currency}
                      className="text-2xl leading-tight font-extrabold tracking-tight text-text"
                    />
                    <span className="text-sm font-semibold text-muted">
                      de <Money value={g.target} currency={g.currency} />
                    </span>
                  </div>
                  <ProgressBar
                    className="mt-3"
                    label={`Progreso de ${g.name}`}
                    value={pct}
                    color={done ? 'var(--positive)' : g.color}
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-bold">
                    <span className="text-text">{Math.round(pct)}% completado</span>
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

                <div className="mt-auto space-y-4">
                  {lastContrib && (
                    <div className="border-t border-border pt-4 text-xs font-semibold text-muted">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                        <span>{lastContrib.amount >= 0 ? 'Último abono' : 'Último retiro'}</span>
                        <Money
                          value={lastContrib.amount}
                          currency={g.currency}
                          abs
                          className="text-sm font-extrabold text-text tabular-nums"
                        />
                      </div>
                      <p className="mt-1">
                        {formatDayLabel(lastContrib.date)}
                        {g.contributions.length > 1 && ` · ${g.contributions.length} movimientos`}
                      </p>
                      {lastContrib.note && <p className="mt-1 text-text">{lastContrib.note}</p>}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="soft"
                      className="flex-1"
                      onClick={() => openContribution(g, 'add')}
                    >
                      <Plus aria-hidden="true" className="h-4 w-4" />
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
                        <Minus aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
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

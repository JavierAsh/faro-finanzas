import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { type SectionGuide, WELCOME_TOUR_STEPS } from '../lib/guide';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';

export function SectionGuideBanner({
  guide,
  visible,
  onDismiss,
  onOpenTour,
}: {
  guide: SectionGuide;
  visible: boolean;
  onDismiss: () => void;
  onOpenTour?: () => void;
}) {
  if (!visible) return null;

  return (
    <aside
      aria-label={guide.title}
      className="mb-5 rounded-2xl border border-primary/20 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <BookOpen className="size-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-text">{guide.title}</h2>
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10.5px] font-bold text-primary">
                Guía rápida
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed font-medium text-muted sm:text-[13px]">
              {guide.summary}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenTour && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenTour}
              className="hidden sm:inline-flex"
            >
              <Compass className="size-3.5" aria-hidden="true" />
              Recorrido
            </Button>
          )}
          <Link
            to={`/guide#${guide.id}`}
            className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:text-primary"
          >
            Manual
          </Link>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Ocultar ${guide.title}`}
            className="focus-ring flex size-9 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {guide.steps.map((stepText, idx) => (
          <li
            key={stepText}
            className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface-2/80 px-3 py-2 text-xs leading-relaxed font-medium text-text"
          >
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-extrabold text-primary-fg">
              {idx + 1}
            </span>
            <span className="min-w-0 wrap-anywhere">{stepText}</span>
          </li>
        ))}
      </ol>

      <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] font-semibold text-muted">
        <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber" aria-hidden="true" />
        <span className="min-w-0 wrap-anywhere">{guide.tip}</span>
      </p>
    </aside>
  );
}

export function WelcomeGuideCard({
  open,
  onClose,
  onNavigate,
  onOpenVoice,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (to: string) => void;
  onOpenVoice: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const total = WELCOME_TOUR_STEPS.length;
  const step = WELCOME_TOUR_STEPS[stepIndex] ?? WELCOME_TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === total - 1;

  const handleAction = () => {
    if (step.actionType === 'voice') {
      onOpenVoice();
      return;
    }
    if (step.to) {
      onNavigate(step.to);
    }
  };

  return (
    <section
      aria-label="Guía rápida de bienvenida"
      className="mb-5 rounded-2xl border border-primary/25 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div>
            <div className="text-[11px] font-extrabold tracking-wide text-primary">
              Guía de bienvenida · Paso {stepIndex + 1} de {total}
            </div>
            <h3 className="text-sm font-extrabold text-text">{step.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía de bienvenida"
          className="focus-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 flex gap-1.5" aria-hidden="true">
        {WELCOME_TOUR_STEPS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStepIndex(idx)}
            tabIndex={-1}
            className={cn(
              'h-1.5 flex-1 cursor-pointer rounded-full transition-colors',
              idx <= stepIndex ? 'bg-primary' : 'bg-surface-3',
            )}
          />
        ))}
      </div>

      <p className="mt-3 text-xs leading-relaxed font-medium text-muted">{step.description}</p>

      <ul className="mt-2.5 space-y-1.5">
        {step.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2 text-xs font-semibold text-text">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-positive" aria-hidden="true" />
            <span className="min-w-0 wrap-anywhere">{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <button
          type="button"
          onClick={handleAction}
          className="focus-ring inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary-soft"
        >
          {step.actionLabel}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5">
          {!isFirst && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Atrás
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              if (isLast) onClose();
              else setStepIndex((i) => Math.min(total - 1, i + 1));
            }}
          >
            {isLast ? 'Listo' : 'Siguiente'}
            {!isLast && <ArrowRight className="size-3.5" aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </section>
  );
}

import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { TourCard } from '../lib/guide';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

export function GuideCardsModal({
  open,
  title,
  cards,
  onClose,
  onNavigate,
  onOpenVoice,
}: {
  open: boolean;
  title: string;
  cards: TourCard[];
  onClose: () => void;
  onNavigate: (to: string) => void;
  onOpenVoice: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open || cards.length === 0) return null;

  const safeIndex = Math.min(stepIndex, cards.length - 1);
  const card = cards[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === cards.length - 1;

  const handleAction = () => {
    if (card.actionType === 'voice') {
      onClose();
      onOpenVoice();
      return;
    }
    if (card.to) {
      onClose();
      onNavigate(card.to);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      subtitle={`Tarjeta ${safeIndex + 1} de ${cards.length}`}
      size="sm"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Omitir
          </Button>
          <div className="flex items-center gap-2">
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
                else setStepIndex((i) => Math.min(cards.length - 1, i + 1));
              }}
            >
              {isLast ? 'Entendido' : 'Siguiente'}
              {!isLast && <ArrowRight className="size-3.5" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Indicador interactivo de tarjetas */}
        <div className="flex gap-1.5" aria-hidden="true">
          {cards.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              tabIndex={-1}
              onClick={() => setStepIndex(idx)}
              className={cn(
                'h-1.5 flex-1 cursor-pointer rounded-full transition-colors',
                idx <= safeIndex ? 'bg-primary' : 'bg-surface-3',
              )}
            />
          ))}
        </div>

        {/* Tarjeta actual */}
        <article className="rounded-2xl border border-primary/20 bg-surface-2 p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg">
              {card.actionLabel ? (
                <Sparkles className="size-4.5" aria-hidden="true" />
              ) : (
                <BookOpen className="size-4.5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-primary">{card.badge}</div>
              <h3 className="text-base font-extrabold text-text">{card.title}</h3>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed font-medium text-muted sm:text-[13px]">
            {card.description}
          </p>

          <ul className="mt-3 space-y-2">
            {card.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-3 py-2 text-xs font-semibold text-text"
              >
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-positive"
                  aria-hidden="true"
                />
                <span className="min-w-0 wrap-anywhere">{bullet}</span>
              </li>
            ))}
          </ul>

          {card.actionLabel && (
            <button
              type="button"
              onClick={handleAction}
              className="focus-ring mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary-soft px-3 py-2 text-xs font-extrabold text-primary transition-colors hover:bg-primary hover:text-primary-fg"
            >
              {card.actionLabel}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </article>
      </div>
    </Modal>
  );
}

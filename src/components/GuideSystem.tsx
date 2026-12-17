import { X } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TourStep } from '../lib/guide';
import { cn } from '../lib/utils';

interface CutoutRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  radius: number;
}

function findVisibleTarget(target?: string): HTMLElement | null {
  if (!target || typeof document === 'undefined') return null;
  const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`);
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 1 && rect.height > 1) return el;
  }
  return null;
}

function resolveCutout(el: HTMLElement, step: TourStep): CutoutRect {
  const rect = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const pad = step.padding ?? 8;
  const left = Math.max(4, rect.left - pad);
  const top = rect.top - pad;
  const width = Math.min(vw - 8, rect.width + pad * 2);
  const height = rect.height + pad * 2;
  const radius = Math.min(step.radius ?? 18, width / 2, height / 2);
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    radius,
  };
}

export function SpotlightTour({
  open,
  steps,
  onClose,
}: {
  open: boolean;
  steps: TourStep[];
  onClose: () => void;
}) {
  const maskId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [availableSteps, setAvailableSteps] = useState<TourStep[]>(steps);
  const [cutout, setCutout] = useState<CutoutRect | null>(null);
  const [cardHeight, setCardHeight] = useState(168);
  const [positionedStepId, setPositionedStepId] = useState<string | null>(null);

  const syncAvailableSteps = useCallback(() => {
    const resolved = steps.filter((s) => !s.target || findVisibleTarget(s.target) !== null);
    setAvailableSteps(resolved.length > 0 ? resolved : steps.slice(0, 1));
  }, [steps]);

  useLayoutEffect(() => {
    if (!open) {
      setPositionedStepId(null);
      return;
    }
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setStepIndex(0);
    syncAvailableSteps();
    const t1 = setTimeout(syncAvailableSteps, 60);
    const t2 = setTimeout(syncAvailableSteps, 240);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      const prev = previousFocusRef.current;
      if (prev?.isConnected) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [open, syncAvailableSteps]);

  const safeIndex = Math.min(stepIndex, Math.max(0, availableSteps.length - 1));
  const activeStep = open ? availableSteps[safeIndex] : undefined;

  // Mantiene el foco dentro del popover sin alterar el scroll ni mostrar aro inicial de teclado
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      cardRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  // Recalcula síncronamente antes del primer pintado para que la tarjeta no brinque desde arriba
  useLayoutEffect(() => {
    if (!open || !activeStep) {
      setCutout(null);
      return;
    }

    const updateRect = () => {
      const targetEl = findVisibleTarget(activeStep.target);
      if (!targetEl) {
        setCutout(null);
      } else {
        setCutout(resolveCutout(targetEl, activeStep));
      }
      if (cardRef.current) {
        setCardHeight(cardRef.current.offsetHeight);
      }
      setPositionedStepId(activeStep.id);
    };

    const el = findVisibleTarget(activeStep.target);
    if (el) {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const isMobile = vw < 640;
      const safeTop = isMobile ? 68 : 96;
      const safeBottom = isMobile ? vh - 76 : vh - 20;
      const pad = activeStep.padding ?? 8;
      const elTop = rect.top - pad;
      const elBottom = rect.bottom + pad;
      const spaceBelow = safeBottom - elBottom;
      const spaceAbove = elTop - safeTop;
      const needsScroll =
        elTop < safeTop || elBottom > safeBottom || (spaceBelow < 175 && spaceAbove < 175);

      if (needsScroll) {
        const absTop = window.scrollY + rect.top;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
        const preferredTop =
          el.getBoundingClientRect().height + 190 <= safeBottom - safeTop
            ? absTop - safeTop - 14
            : absTop - vh * 0.28;
        const targetScroll = Math.max(0, Math.min(maxScroll, preferredTop));
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
    }

    updateRect();

    let rafId = 0;
    const startTime = performance.now();
    const tick = () => {
      updateRect();
      if (performance.now() - startTime < 520) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect);
    window.visualViewport?.addEventListener('resize', updateRect);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
      window.visualViewport?.removeEventListener('resize', updateRect);
    };
  }, [open, activeStep]);

  const isFirst = safeIndex === 0;
  const isLast = safeIndex >= availableSteps.length - 1;

  const goNext = useCallback(() => {
    if (isLast) onClose();
    else setStepIndex((i) => Math.min(availableSteps.length - 1, i + 1));
  }, [isLast, availableSteps.length, onClose]);

  const goPrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' && safeIndex > 0) {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, goNext, goPrev, safeIndex]);

  const popoverStyle = useMemo(() => {
    if (typeof window === 'undefined') return {};
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(320, vw - 24);
    const isMobile = vw < 640;
    const safeTop = isMobile ? 64 : 16;
    const safeBottom = isMobile ? vh - 76 : vh - 16;
    const gap = 12;

    if (!cutout) {
      return {
        width: cardW,
        left: Math.round((vw - cardW) / 2),
        top: Math.round(Math.max(16, (vh - cardHeight) / 2)),
      };
    }

    const spaceBelow = safeBottom - cutout.bottom;
    const spaceAbove = cutout.top - safeTop;
    const placeBelow = spaceBelow >= cardHeight + gap || spaceBelow >= spaceAbove;
    const rawTop = placeBelow ? cutout.bottom + gap : cutout.top - gap - cardHeight;
    const top = Math.max(12, Math.min(safeBottom - cardHeight, rawTop));

    const idealLeft =
      cutout.width >= cardW ? cutout.left : cutout.left + (cutout.width - cardW) / 2;
    const left = Math.max(12, Math.min(vw - cardW - 12, idealLeft));

    return {
      width: cardW,
      left: Math.round(left),
      top: Math.round(top),
    };
  }, [cutout, cardHeight]);

  if (!open || !activeStep || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-spotlight-tour="1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
      aria-describedby="spotlight-tour-desc"
      className="fixed inset-0 z-[150]"
    >
      {/* Fondo oscurecido con ventana iluminada sobre el elemento real */}
      <svg className="fixed inset-0 size-full" aria-hidden="true">
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            {cutout && (
              <rect
                x={cutout.left}
                y={cutout.top}
                width={cutout.width}
                height={cutout.height}
                rx={cutout.radius}
                ry={cutout.radius}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(7, 11, 22, 0.76)" mask={`url(#${maskId})`} />
      </svg>

      {/* Halo sutil sobre el recorte activo */}
      {cutout && (
        <div
          aria-hidden="true"
          style={{
            left: cutout.left,
            top: cutout.top,
            width: cutout.width,
            height: cutout.height,
            borderRadius: cutout.radius,
          }}
          className="pointer-events-none fixed shadow-[0_0_0_2px_rgba(255,255,255,0.22),0_0_28px_rgba(37,99,235,0.28)] transition-[left,top,width,height,border-radius] duration-200 ease-out"
        />
      )}

      {/* Tarjeta flotante estilo Rial */}
      <div
        ref={cardRef}
        tabIndex={-1}
        style={popoverStyle}
        className={cn(
          'fixed z-10 rounded-[22px] border border-border bg-surface p-4 text-text shadow-[0_24px_60px_-14px_rgba(0,0,0,0.55)] outline-none dark:border-white/12 dark:bg-surface-2',
          positionedStepId !== activeStep.id && 'opacity-0',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <h3
            id="spotlight-tour-title"
            className="text-[15px] leading-snug font-extrabold text-text"
          >
            {activeStep.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar recorrido"
            className="focus-ring -mt-0.5 -mr-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p
          id="spotlight-tour-desc"
          className="mt-1.5 text-[13px] leading-relaxed font-medium text-muted"
        >
          {activeStep.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          {isFirst ? (
            <button
              type="button"
              onClick={onClose}
              className="focus-ring cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-bold text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              Omitir
            </button>
          ) : (
            <button
              type="button"
              onClick={goPrev}
              className="focus-ring cursor-pointer rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-xs font-extrabold text-text transition-colors hover:bg-surface-3 dark:border-white/12 dark:bg-surface-3"
            >
              Atrás
            </button>
          )}

          {availableSteps.length > 1 && (
            <div className="flex items-center gap-1" aria-hidden="true">
              {availableSteps.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setStepIndex(idx)}
                  className={cn(
                    'h-1.5 cursor-pointer rounded-full transition-all',
                    idx === safeIndex ? 'w-4 bg-primary' : 'w-1.5 bg-muted/35 hover:bg-muted/65',
                  )}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={goNext}
            className="focus-ring cursor-pointer rounded-full bg-primary px-4 py-1.5 text-xs font-extrabold text-primary-fg shadow-xs transition-colors hover:bg-primary/90"
          >
            {isLast ? 'Listo' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

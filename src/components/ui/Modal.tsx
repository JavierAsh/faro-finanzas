import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Oculta el botón de cerrar (p. ej. mientras se guarda) */
  hideClose?: boolean;
}

const sizeCls: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-3xl',
};

// Los avisos de validación pueden aparecer fuera de la parte visible del formulario.
export function revealFormError(element: HTMLElement | null) {
  if (!element) return;
  // Espera a que el navegador recalcule el desplazamiento tras insertar el aviso.
  requestAnimationFrame(() => element.scrollIntoView({ block: 'nearest' }));
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  hideClose,
}: ModalProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Mantiene el foco dentro del modal sin provocar saltos de scroll o teclado en móvil.
  useLayoutEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const sheet = sheetRef.current;
    if (sheet) {
      if (window.matchMedia('(pointer: fine)').matches) {
        const field = sheet.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
        );
        (field ?? sheet).focus({ preventScroll: true });
      } else {
        sheet.focus({ preventScroll: true });
      }
    }
    return () => {
      const prev = previousFocusRef.current;
      if (prev?.isConnected) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [open]);

  // Cierra solo el modal más superficial al presionar Escape.
  useEffect(() => {
    if (!open || hideClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const sheets = document.querySelectorAll('[data-modal-sheet="1"]');
      const topmost = sheets[sheets.length - 1];
      if (topmost === sheetRef.current) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, hideClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-modal-open="true"
      className="fixed inset-0 z-[200] flex items-end justify-center overflow-hidden pt-[max(1rem,env(safe-area-inset-top))] sm:items-center sm:p-4"
    >
      <div
        className="absolute inset-0 bg-navy/40 backdrop-blur-[3px]"
        onClick={hideClose ? undefined : onClose}
        aria-hidden="true"
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-modal-sheet="1"
        className={cn(
          'animate-sheet-in relative z-10 flex max-h-full w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface text-text shadow-[var(--shadow-pop)] outline-none sm:max-h-[88dvh] sm:rounded-3xl',
          sizeCls[size],
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-surface-3 sm:hidden" />
        <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-3 pb-3 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-lg font-extrabold tracking-[-0.01em] text-text sm:text-xl"
            >
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-[13px] font-medium text-muted">{subtitle}</p>}
          </div>
          {!hideClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="focus-ring -mt-1 -mr-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6',
            footer ? 'pb-5' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5',
          )}
        >
          {children}
        </div>
        {footer && (
          <div className="modal-footer shrink-0 border-t border-border bg-surface px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

import { X } from 'lucide-react';
import { type ReactNode, useId, useLayoutEffect, useRef } from 'react';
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  // El diálogo nativo limita el foco al panel superior y lo devuelve al cerrar.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    if (window.matchMedia('(pointer: fine)').matches) {
      const field = dialog.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      field?.focus({ preventScroll: true });
    }
    return () => dialog.close();
  }, [open]);

  if (!open) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-end justify-center overflow-hidden bg-transparent text-text open:flex backdrop:bg-navy/40 backdrop:backdrop-blur-[3px] sm:items-center sm:p-4"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!hideClose) onClose();
      }}
    >
      <div
        className="absolute inset-0"
        onClick={hideClose ? undefined : onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          'animate-sheet-in relative flex max-h-[93dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-[var(--shadow-pop)] outline-none sm:max-h-[88dvh] sm:rounded-3xl',
          sizeCls[size],
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-surface-3 sm:hidden" />
        <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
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
              className="focus-ring -mr-1 -mt-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6">
          {children}
        </div>
        {footer && (
          <div className="modal-footer shrink-0 border-t border-border bg-surface px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

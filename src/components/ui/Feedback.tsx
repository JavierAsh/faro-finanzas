import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { useApp } from '../../store/AppProvider';
import { Logo } from '../Logo';
import { Button } from './Button';
import { Modal } from './Modal';

/* ------------------------------- EmptyState ------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}
    >
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        {icon}
      </div>
      <h3 className="text-base font-extrabold text-text">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm font-medium leading-relaxed text-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ------------------------------- ConfirmDialog ------------------------------- */

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            className="flex-1"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm font-medium leading-relaxed text-muted">{message}</p>
    </Modal>
  );
}

/* ------------------------------- Toasts ------------------------------- */

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[400] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:items-end sm:px-0">
      {toasts.map((t) => {
        const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
        return (
          <div
            key={t.id}
            role="status"
            className={cn(
              'animate-pop-in pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-semibold shadow-[var(--shadow-pop)] backdrop-blur-md',
              t.type === 'success' && 'border-primary/25 bg-surface/95 text-text',
              t.type === 'error' && 'border-danger/30 bg-surface/95 text-text',
              t.type === 'info' && 'border-border bg-surface/95 text-text',
            )}
          >
            <Icon
              className={cn(
                'mt-0.5 h-[18px] w-[18px] shrink-0',
                t.type === 'success' && 'text-positive',
                t.type === 'error' && 'text-danger',
                t.type === 'info' && 'text-info',
              )}
            />
            <span className="min-w-0 flex-1 leading-snug wrap-anywhere">{t.message}</span>
            <button
              type="button"
              aria-label="Cerrar notificación"
              onClick={() => dismissToast(t.id)}
              className="focus-ring -mr-1 -mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-faint hover:bg-surface-2 hover:text-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------- Splash ------------------------------- */

export function SplashScreen({ label = 'Cargando tus finanzas…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg">
      <Logo compact imgClassName="size-16 animate-pulse-soft" />
      <div className="flex items-center gap-2 text-sm font-bold text-muted">
        <span className="h-4 w-4 animate-spinner rounded-full border-2 border-border border-t-primary" />
        {label}
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

/* ------------------------------- Field ------------------------------- */

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
  htmlFor?: string;
}

export function Field({ label, hint, error, className, children, htmlFor }: FieldProps) {
  return (
    <label className={cn('block min-w-0', className)} htmlFor={htmlFor}>
      {label && <span className="mb-2 block text-sm font-bold text-text">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-semibold text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs font-medium text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

/* ------------------------------- Segmented ------------------------------- */

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  tone?: 'default' | 'positive' | 'negative' | 'info';
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  label?: string;
  panelId?: string;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  /** Muestra 2 columnas uniformes en pantallas pequeñas antes de pasar a fila única */
  mobileGrid?: boolean;
}

export function Segmented<T extends string>({
  options,
  label,
  panelId,
  value,
  onChange,
  className,
  size = 'md',
  mobileGrid = false,
}: SegmentedProps<T>) {
  return (
    <div
      className={cn(
        mobileGrid
          ? 'grid w-full grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1 sm:flex sm:gap-0'
          : 'flex w-full rounded-2xl bg-surface-2 p-1',
        className,
      )}
      role="tablist"
      aria-label={label}
    >
      {options.map((opt, i) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            id={panelId && `${panelId}-${opt.value}`}
            aria-controls={panelId}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => {
              const index = {
                ArrowLeft: (i + options.length - 1) % options.length,
                ArrowRight: (i + 1) % options.length,
                Home: 0,
                End: options.length - 1,
              }[e.key];
              if (index === undefined) return;
              e.preventDefault();
              const tabs = e.currentTarget.parentElement?.querySelectorAll('button');
              tabs?.[index].focus();
              onChange(options[index].value);
            }}
            onClick={() => onChange(opt.value)}
            className={cn(
              'focus-ring flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl font-bold transition duration-150',
              size === 'sm'
                ? 'min-h-10 px-2.5 text-[12.5px] sm:min-h-8 sm:h-8 sm:px-2'
                : 'h-10 px-3 text-[13.5px]',
              active
                ? 'bg-surface text-primary shadow-[0_1px_2px_rgba(16,24,40,0.08),0_4px_12px_-6px_rgba(16,24,40,0.18)]'
                : 'text-muted hover:text-text',
            )}
          >
            {opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- Toggle ------------------------------- */

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  /** Muestra solo el interruptor; la etiqueta queda para lectores de pantalla */
  hideText?: boolean;
}

export function Toggle({ checked, onChange, label, description, disabled, hideText }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      {(label || description) && !hideText && (
        <div className="min-w-0">
          {label && <div className="text-sm font-bold text-text">{label}</div>}
          {description && (
            <div className="mt-0.5 text-xs font-medium leading-relaxed text-muted">
              {description}
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="group -my-1.5 inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:my-0 sm:h-9"
      >
        <span
          className={cn(
            'relative block h-7 w-12 rounded-full transition-colors duration-200 group-focus-visible:ring-2 group-focus-visible:ring-primary group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg',
            checked ? 'bg-primary' : 'bg-faint',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-primary-fg shadow-[0_2px_6px_rgba(16,24,40,0.25)] transition-transform duration-200',
              checked && 'translate-x-5',
            )}
          />
        </span>
      </button>
    </div>
  );
}

/* ------------------------------- ProgressBar ------------------------------- */

interface ProgressBarProps {
  label?: string;
  value: number;
  color?: string;
  trackClassName?: string;
  className?: string;
  height?: number;
}

export function ProgressBar({
  label = 'Progreso',
  value,
  color,
  trackClassName,
  className,
  height = 8,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-surface-2', trackClassName, className)}
      style={{ height }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width,background-color] duration-500"
        style={{ width: `${pct}%`, backgroundColor: color ?? 'var(--primary)' }}
      />
    </div>
  );
}

/* ------------------------------- ColorPicker ------------------------------- */

export function ColorPicker({
  colors,
  value,
  onChange,
}: {
  colors: string[];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={`Color ${color}`}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
          className={cn(
            'focus-ring h-8 w-8 cursor-pointer rounded-full transition-transform hover:scale-110',
            value === color && 'ring-2 ring-offset-2 ring-offset-surface',
          )}
          style={{
            backgroundColor: color,
            boxShadow: value === color ? `0 0 0 2px ${color}` : undefined,
          }}
        />
      ))}
    </div>
  );
}

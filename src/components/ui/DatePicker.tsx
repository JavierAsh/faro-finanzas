import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toISO } from '../../lib/finance';
import { cn } from '../../lib/utils';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function parseSafe(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = parseISO(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Elegir fecha',
  allowClear = false,
  disabled,
  className,
  id,
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}) {
  const selected = useMemo(() => parseSafe(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => startOfMonth(selected ?? new Date()));
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setViewMonth(startOfMonth(selected ?? new Date()));
  }, [open, selected]);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const popWidth = Math.min(296, vw - 16);
    const spaceBelow = vh - rect.bottom;
    const spaceAbove = rect.top;
    const above = spaceBelow < 340 && spaceAbove > spaceBelow;
    const left = Math.max(8, Math.min(rect.left, vw - popWidth - 8));
    const maxHeight = Math.max(220, Math.min(390, (above ? spaceAbove : spaceBelow) - 14));

    const layoutH = document.documentElement.clientHeight || window.innerHeight;
    setCoords(
      above
        ? {
            bottom: Math.max(8, layoutH - rect.top + 6),
            left,
            width: popWidth,
            maxHeight,
          }
        : {
            top: rect.bottom + 6,
            left,
            width: popWidth,
            maxHeight,
          },
    );
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };
    const onScrollOrResize = () => updatePosition();
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.visualViewport?.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.visualViewport?.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, updatePosition]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [viewMonth]);

  const today = new Date();
  const formatted = selected ? format(selected, 'd MMM yyyy', { locale: es }) : '';
  const maxYear = today.getFullYear() + 10;
  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = maxYear; y >= 1925; y--) arr.push(y);
    return arr;
  }, [maxYear]);
  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => ({
        value: m,
        label: format(new Date(2026, m, 1), 'MMMM', { locale: es }),
      })),
    [],
  );

  return (
    <>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          onClick={() => !disabled && setOpen((v) => !v)}
          className={cn(
            'field focus-ring flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left',
            allowClear && selected && 'pr-9',
            open && 'border-primary ring-3 ring-primary/18',
            className,
          )}
        >
          <span className={cn('truncate', !formatted && 'font-medium text-faint')}>
            {formatted || placeholder}
          </span>
          <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden="true" />
        </button>
        {allowClear && selected && !disabled && (
          <button
            type="button"
            aria-label="Limpiar fecha"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="focus-ring absolute right-8 flex size-6 cursor-pointer items-center justify-center rounded-md text-faint hover:bg-surface-2 hover:text-text"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            aria-label={ariaLabel ?? 'Calendario'}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className="animate-pop-in z-[300] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-3 shadow-[var(--shadow-pop)]"
          >
            <div className="mb-2.5 flex items-center justify-between gap-1">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                className="focus-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-text"
              >
                <ChevronLeft className="size-4" />
              </button>
              <div className="flex min-w-0 items-center gap-1">
                <select
                  aria-label="Mes"
                  value={viewMonth.getMonth()}
                  onChange={(e) => {
                    const nextMonth = Number(e.target.value);
                    setViewMonth(new Date(viewMonth.getFullYear(), nextMonth, 1));
                  }}
                  className="focus-ring cursor-pointer rounded-lg border border-border bg-surface-2 px-1.5 py-1 text-xs font-extrabold capitalize text-text"
                >
                  {monthOptions.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Año"
                  value={viewMonth.getFullYear()}
                  onChange={(e) => {
                    const nextYear = Number(e.target.value);
                    setViewMonth(new Date(nextYear, viewMonth.getMonth(), 1));
                  }}
                  className="focus-ring cursor-pointer rounded-lg border border-border bg-surface-2 px-1.5 py-1 text-xs font-extrabold tabular-nums text-text"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                className="focus-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-text"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold text-faint">
              {WEEKDAYS.map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {days.map((day) => {
                const inMonth = isSameMonth(day, viewMonth);
                const isSelected = Boolean(selected && isSameDay(day, selected));
                const isToday = isSameDay(day, today);
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => {
                      onChange(toISO(day));
                      setOpen(false);
                      triggerRef.current?.focus({ preventScroll: true });
                    }}
                    className={cn(
                      'focus-ring flex h-9 cursor-pointer items-center justify-center rounded-xl text-xs font-bold transition-colors',
                      isSelected
                        ? 'bg-primary text-primary-fg shadow-xs'
                        : inMonth
                          ? 'text-text hover:bg-surface-2'
                          : 'text-faint/55 hover:bg-surface-2',
                      isToday && !isSelected && 'ring-1 ring-primary text-primary',
                    )}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2">
              <button
                type="button"
                onClick={() => {
                  onChange(toISO(today));
                  setOpen(false);
                  triggerRef.current?.focus({ preventScroll: true });
                }}
                className="focus-ring cursor-pointer rounded-lg px-2 py-1 text-xs font-extrabold text-primary hover:bg-primary-soft"
              >
                Hoy
              </button>
              {allowClear && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                    triggerRef.current?.focus({ preventScroll: true });
                  }}
                  className="focus-ring cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-muted hover:bg-surface-2 hover:text-text"
                >
                  Sin fecha
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

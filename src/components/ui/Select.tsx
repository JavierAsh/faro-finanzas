import { Check, ChevronDown, Search } from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar…',
  disabled,
  searchable = false,
  className,
  id,
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q),
    );
  }, [options, query]);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const spaceBelow = vh - rect.bottom;
    const spaceAbove = rect.top;
    const above = spaceBelow < 240 && spaceAbove > spaceBelow;
    const width = Math.min(Math.max(rect.width, 168), vw - 16);
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const maxHeight = Math.max(140, Math.min(310, (above ? spaceAbove : spaceBelow) - 14));

    const layoutH = document.documentElement.clientHeight || window.innerHeight;
    setCoords(
      above
        ? {
            bottom: Math.max(8, layoutH - rect.top + 6),
            left,
            width,
            maxHeight,
          }
        : {
            top: rect.bottom + 6,
            left,
            width,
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
    if (searchable && window.matchMedia('(pointer: fine)').matches) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open, searchable, updatePosition]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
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

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-controls={listId}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'field focus-ring flex min-h-11 cursor-pointer items-center justify-between gap-2 text-left',
          open && 'border-primary ring-3 ring-primary/18',
          className,
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selected?.icon}
          <span className={cn('truncate', !selected && 'font-medium text-faint')}>
            {selected ? selected.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted transition-transform duration-150',
            open && 'rotate-180 text-primary',
          )}
          aria-hidden="true"
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: coords.top,
              bottom: coords.bottom,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className="animate-pop-in z-[300] flex flex-col overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-[var(--shadow-pop)]"
          >
            {searchable && (
              <div className="relative mb-1.5 shrink-0 px-1 pt-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 pt-0.5 text-faint"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar…"
                  className="field h-9 rounded-xl pl-8 text-xs"
                />
              </div>
            )}
            <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs font-semibold text-muted">
                  Sin resultados
                </div>
              ) : (
                filtered.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={opt.disabled}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        triggerRef.current?.focus({ preventScroll: true });
                      }}
                      className={cn(
                        'focus-ring flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                        active
                          ? 'bg-primary-soft font-bold text-primary'
                          : 'font-semibold text-text hover:bg-surface-2',
                      )}
                    >
                      {opt.icon}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{opt.label}</span>
                        {opt.hint && (
                          <span className="block truncate text-[11px] font-medium text-muted">
                            {opt.hint}
                          </span>
                        )}
                      </span>
                      {active && (
                        <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

import { useState } from 'react';
import {
  ICON_CATEGORIES,
  type IconCategoryId,
  PICKABLE_ICONS,
  resolveIconName,
} from '../lib/icons';
import { cn } from '../lib/utils';

export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (iconId: string) => void;
}) {
  const [group, setGroup] = useState<'all' | IconCategoryId>('all');
  const selected = resolveIconName(value);

  const visibleGroups =
    group === 'all' ? ICON_CATEGORIES : ICON_CATEGORIES.filter((category) => category.id === group);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Categorías de iconos">
        <button
          type="button"
          role="tab"
          aria-selected={group === 'all'}
          onClick={() => setGroup('all')}
          className={cn(
            'focus-ring cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors',
            group === 'all'
              ? 'bg-primary text-primary-fg'
              : 'bg-surface-2 text-muted hover:bg-surface-3 hover:text-text',
          )}
        >
          Todos ({PICKABLE_ICONS.length})
        </button>
        {ICON_CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={group === category.id}
            onClick={() => setGroup(category.id)}
            className={cn(
              'focus-ring cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors',
              group === category.id
                ? 'bg-primary text-primary-fg'
                : 'bg-surface-2 text-muted hover:bg-surface-3 hover:text-text',
            )}
          >
            {category.label}
          </button>
        ))}
      </div>

      <div className="max-h-[196px] space-y-3 overflow-y-auto rounded-2xl border border-border bg-surface-2 p-2.5">
        {visibleGroups.map((category) => {
          const items = PICKABLE_ICONS.filter((entry) => entry.category === category.id);
          return (
            <div key={category.id}>
              <div className="mb-1.5 px-1 text-[11px] font-extrabold tracking-wide text-faint uppercase">
                {category.label}
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
                {items.map((entry) => {
                  const Icon = entry.icon;
                  const active = selected === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      title={entry.label}
                      aria-label={`Icono: ${entry.label}`}
                      aria-pressed={active}
                      onClick={() => onChange(entry.id)}
                      className={cn(
                        'focus-ring flex h-9 cursor-pointer items-center justify-center rounded-xl transition-all hover:bg-surface-3',
                        active
                          ? 'bg-surface text-primary shadow-[0_0_0_2px_var(--primary)]'
                          : 'text-text',
                      )}
                    >
                      <Icon className="size-[18px]" strokeWidth={2.1} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

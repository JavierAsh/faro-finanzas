import { ArrowRight, History, Sparkles, Tag, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Segmented } from '../components/ui/Controls';
import { CHANGELOG_RELEASES, type ChangelogCategory } from '../lib/changelog';
import { cn } from '../lib/utils';
import { APP_CHANNEL_LABEL, APP_VERSION_LABEL } from '../lib/version';

type CategoryFilter = 'all' | ChangelogCategory;

const CATEGORY_META: Record<
  ChangelogCategory,
  { label: string; badgeClass: string; icon: typeof Sparkles }
> = {
  added: {
    label: 'Nuevo',
    badgeClass: 'bg-positive-soft text-positive',
    icon: Sparkles,
  },
  changed: {
    label: 'Mejorado',
    badgeClass: 'bg-primary-soft text-primary',
    icon: Tag,
  },
  fixed: {
    label: 'Corregido',
    badgeClass: 'bg-amber-soft text-amber',
    icon: Wrench,
  },
  removed: {
    label: 'Eliminado',
    badgeClass: 'bg-danger-soft text-danger',
    icon: History,
  },
};

export default function Changelog() {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const visibleReleases = CHANGELOG_RELEASES.map((release) => ({
    ...release,
    sections:
      filter === 'all'
        ? release.sections
        : release.sections.filter((section) => section.category === filter),
  })).filter((release) => release.sections.length > 0);

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[11.5px] font-extrabold text-primary">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              {APP_VERSION_LABEL} · {APP_CHANNEL_LABEL}
            </span>
            <h2 className="mt-2.5 text-xl font-black tracking-tight text-text sm:text-2xl">
              Historial de novedades
            </h2>
            <p className="mt-1 max-w-2xl text-sm font-medium text-muted">
              Todo lo que vamos agregando, puliendo y corrigiendo en Marea para manejar tus finanzas
              en bolívares y divisas.
            </p>
          </div>
          <Link
            to="/support"
            className="focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 px-4 text-xs font-extrabold text-text transition-colors hover:border-border-strong"
          >
            Reportar una mejora <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-5">
          <Segmented<CategoryFilter>
            value={filter}
            onChange={setFilter}
            className="sm:w-auto sm:inline-flex"
            options={[
              { value: 'all', label: 'Todo' },
              { value: 'added', label: 'Nuevo' },
              { value: 'changed', label: 'Mejorado' },
              { value: 'fixed', label: 'Corregido' },
            ]}
          />
        </div>
      </section>

      <div className="space-y-4">
        {visibleReleases.map((release) => (
          <article key={release.version} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold tracking-tight text-text sm:text-lg">
                    {release.version}
                  </h3>
                  {release.current && (
                    <span className="rounded-full bg-positive-soft px-2.5 py-0.5 text-[11px] font-extrabold text-positive">
                      Actual
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-text">{release.title}</p>
              </div>
              <time
                dateTime={release.date}
                className="rounded-xl bg-surface-2 px-3 py-1 text-xs font-bold text-muted tabular-nums"
              >
                {release.date}
              </time>
            </div>

            <div className="mt-4 space-y-4">
              {release.sections.map((section) => {
                const meta = CATEGORY_META[section.category];
                const Icon = meta.icon;
                return (
                  <div key={section.category}>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-extrabold',
                        meta.badgeClass,
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <ul className="mt-2.5 space-y-2">
                      {section.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[13.5px] leading-relaxed font-medium text-muted"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

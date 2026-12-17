import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Compass,
  Keyboard,
  Lightbulb,
  Mic,
  RotateCcw,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { SECTION_GUIDES } from '../lib/guide';
import { NAV_HELP, NAV_MAIN, NAV_SETTINGS } from '../lib/nav';
import { normalizeSpeechText, VOICE_EXAMPLE_PHRASES } from '../lib/voice';
import { useApp } from '../store/AppProvider';

const ALL_NAV_ITEMS = [...NAV_MAIN, ...NAV_SETTINGS, ...NAV_HELP];

export default function Guide() {
  const { toast } = useApp();
  const { openWelcomeTour, resetSectionGuides, openVoiceDictation } = useShell();
  const [query, setQuery] = useState('');
  const location = useLocation();

  useEffect(() => {
    const hash = location.hash.replace(/^#/, '');
    if (!hash) return;
    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const sections = useMemo(() => {
    const items = SECTION_GUIDES.filter((g) => g.id !== 'guide');
    const q = normalizeSpeechText(query);
    if (!q) return items;
    return items.filter((g) => {
      const haystack = normalizeSpeechText(
        `${g.title} ${g.summary} ${g.steps.join(' ')} ${g.tip} ${g.keywords.join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [query]);

  return (
    <div className="animate-fade-up space-y-6">
      {/* Cabecera */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <BookOpen className="size-5.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-black tracking-tight text-text sm:text-2xl">
                Manual de uso de Marea
              </h2>
              <p className="mt-1 max-w-2xl text-sm font-medium text-muted">
                Aprende a sacarle el jugo a tus cuentas en bolívares y divisas, el dictado por voz,
                el control de cuotas de Cashea y las herramientas de planificación.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Button variant="secondary" size="sm" onClick={openWelcomeTour}>
              <Compass className="size-4 text-primary" aria-hidden="true" />
              Iniciar recorrido
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                resetSectionGuides();
                toast('Recorridos reactivados en todas las secciones.', 'success');
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Restaurar recorridos
            </Button>
            <Button size="sm" className="col-span-2 sm:col-span-1" onClick={openVoiceDictation}>
              <Mic className="size-4" aria-hidden="true" />
              Probar dictado
            </Button>
          </div>
        </div>

        {/* Buscador del manual */}
        <div className="relative mt-5">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar en el manual (ej. cashea, voz, BCV, respaldo, presupuesto…)"
            aria-label="Buscar en el manual"
            className="field h-11 pr-10 pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="focus-ring absolute top-1/2 right-2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* Guías destacadas cuando no se está filtrando */}
      {!query.trim() && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Mic className="size-4.5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-extrabold text-text">Dictado por voz</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed font-medium text-muted">
              Pulsa <strong className="text-text">Dictar</strong> (o la tecla{' '}
              <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 text-[11px] font-bold">
                V
              </kbd>
              ) y habla natural. Si dices dólares pero pagas desde Banesco en bolívares, Marea
              convierte el monto a la tasa actual.
            </p>
            <ul className="mt-3 space-y-1.5">
              {VOICE_EXAMPLE_PHRASES.map((ex) => (
                <li
                  key={ex}
                  className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs font-semibold text-text"
                >
                  «{ex}»
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-amber-soft text-amber">
                <CalendarClock className="size-4.5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-extrabold text-text">Control de Cashea</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed font-medium text-muted">
              Pensado para tus compras por cuotas en Venezuela:
            </p>
            <ol className="mt-3 space-y-2 text-xs font-medium text-text">
              <li className="flex gap-2">
                <span className="font-extrabold text-primary">1.</span>
                <span>Configura tu nivel y línea asignada en USD.</span>
              </li>
              <li className="flex gap-2">
                <span className="font-extrabold text-primary">2.</span>
                <span>
                  Registra la compra, la inicial (0%, 40%, 50%, 60% o monto libre) y las cuotas cada
                  14 días.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="font-extrabold text-primary">3.</span>
                <span>
                  Al pagar una cuota puedes descontarla de tu cuenta en Bs. o divisas y liberar tu
                  línea.
                </span>
              </li>
            </ol>
            <Link
              to="/cashea"
              className="focus-ring mt-2 inline-flex min-h-10 items-center gap-1 py-1 text-xs font-extrabold text-primary hover:underline sm:mt-4 sm:min-h-8"
            >
              Ir a Cashea <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-info-soft text-info">
                <Keyboard className="size-4.5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-extrabold text-text">Atajos y app móvil</h3>
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                <dt className="font-semibold text-muted">Nuevo movimiento</dt>
                <dd className="rounded border border-border bg-surface px-2 py-0.5 font-extrabold text-text">
                  N
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                <dt className="font-semibold text-muted">Dictar por voz</dt>
                <dd className="rounded border border-border bg-surface px-2 py-0.5 font-extrabold text-text">
                  V
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                <dt className="font-semibold text-muted">Guía de la sección</dt>
                <dd className="rounded border border-border bg-surface px-2 py-0.5 font-extrabold text-text">
                  Botón ?
                </dd>
              </div>
            </dl>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed font-medium text-muted">
              <Smartphone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Para instalarla en tu teléfono: en iPhone usa Safari → Compartir → «Añadir a
                pantalla de inicio»; en Android usa Chrome → «Instalar aplicación».
              </span>
            </p>
          </section>
        </div>
      )}

      {/* Guías por sección */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold tracking-tight text-text">
            Guía paso a paso por sección ({sections.length})
          </h3>
        </div>

        {sections.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm font-bold text-text">No encontramos resultados para «{query}».</p>
            <p className="mt-1 text-xs font-medium text-muted">
              Prueba con otra palabra como «cashea», «voz», «cuentas», «tasas» o «respaldo».
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sections.map((g) => {
              const nav = ALL_NAV_ITEMS.find((item) => item.to === g.path);
              const Icon = nav?.icon ?? BookOpen;
              return (
                <article
                  key={g.id}
                  id={g.id}
                  className="card scroll-mt-28 flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h4 className="text-base font-extrabold text-text">{g.title}</h4>
                          <p className="mt-0.5 text-xs font-medium text-muted">{g.summary}</p>
                        </div>
                      </div>
                    </div>

                    <ol className="mt-4 space-y-2">
                      {g.steps.map((stepText, idx) => (
                        <li
                          key={stepText}
                          className="flex items-start gap-2.5 text-xs leading-relaxed font-medium text-text"
                        >
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-extrabold text-primary">
                            {idx + 1}
                          </span>
                          <span>{stepText}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="mt-4 space-y-1 border-t border-border/70 pt-3">
                    <p className="flex items-start gap-2 pb-1 text-xs font-semibold text-muted">
                      <Lightbulb
                        className="mt-0.5 size-3.5 shrink-0 text-amber"
                        aria-hidden="true"
                      />
                      <span>{g.tip}</span>
                    </p>
                    <Link
                      to={g.path}
                      className="focus-ring inline-flex min-h-10 items-center gap-1.5 py-1 text-xs font-extrabold text-primary hover:underline sm:min-h-8"
                    >
                      Ir a {nav?.label ?? g.title}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

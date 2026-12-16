import { ArrowRight, BarChart3, Cloud, Globe2, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';
import { APP_VERSION_LABEL, IS_BETA } from '../lib/version';
import { useApp } from '../store/AppProvider';

const BASE_OPTIONS = [
  { code: 'USD', symbol: '$', name: 'Dólar' },
  { code: 'VES', symbol: 'Bs.', name: 'Bolívar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
];

export function BrandPanel({
  title,
  subtitle,
  bullets,
}: {
  title: string;
  subtitle: string;
  bullets: { icon: ReactNode; title: string; text: string }[];
}) {
  return (
    <div className="hero-pattern relative hidden flex-col justify-between overflow-hidden p-9 text-white lg:flex xl:p-11">
      <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-10 h-40 w-40 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute top-[38%] right-16 h-24 w-24 rounded-full border border-white/10" />

      <div className="relative flex items-center gap-2.5">
        <img src="/favicon.svg" alt="Marea" className="h-10 w-10 rounded-xl ring-1 ring-white/15" />
        <span className="text-2xl font-extrabold tracking-[-0.03em] text-white">Marea</span>
      </div>

      <div className="relative my-10">
        <h1 className="max-w-md text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-white xl:text-[46px]">
          {title}
        </h1>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed font-medium text-white/70">
          {subtitle}
        </p>

        <div className="mt-10 space-y-4">
          {bullets.map((b) => (
            <div key={b.title} className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/10">
                {b.icon}
              </span>
              <div>
                <div className="text-sm font-extrabold text-white">{b.title}</div>
                <div className="mt-0.5 max-w-xs text-[12.5px] leading-relaxed font-medium text-white/60">
                  {b.text}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative flex items-center gap-2 text-[11.5px] font-bold text-white/50">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Hecho para Venezuela · Multidivisa · Instalable como app
      </div>
    </div>
  );
}

export default function Onboarding() {
  const { completeOnboarding, cloudEnabled } = useApp();
  const [name, setName] = useState('');
  const [base, setBase] = useState('USD');

  const start = (withDemo: boolean) => {
    const finalName = name.trim() || (withDemo ? 'Invitado' : 'Mis finanzas');
    completeOnboarding(finalName, base, withDemo);
  };

  return (
    <div className="min-h-dvh bg-bg p-3 sm:p-5">
      <div className="mx-auto grid min-h-[calc(100dvh-1.5rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-card)] sm:min-h-[calc(100dvh-2.5rem)] lg:grid-cols-[1.05fr_1fr]">
        <BrandPanel
          title="Tus finanzas, con rumbo."
          subtitle="Organiza tus cuentas, gastos y metas en bolívares, dólares y cripto. Todo en un solo lugar, pensado para Venezuela."
          bullets={[
            {
              icon: <Wallet className="h-5 w-5" />,
              title: 'Cuentas multidivisa',
              text: 'Bancos, efectivo, Zinli, USDT y más, con tasas de cambio actualizadas.',
            },
            {
              icon: <BarChart3 className="h-5 w-5" />,
              title: 'Presupuestos y analíticas',
              text: 'Mira en qué se va tu dinero y cuánto te queda cada mes.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5" />,
              title: 'Deudas y metas claras',
              text: 'Controla lo que te deben, lo que debes y lo que estás ahorrando.',
            },
          ]}
        />

        <div className="flex flex-col justify-center overflow-y-auto px-5 py-8 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <img src="/favicon.svg" alt="Marea" className="h-10 w-10 rounded-xl" />
              <span className="text-2xl font-extrabold tracking-[-0.03em] text-text">Marea</span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[11.5px] font-extrabold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Primeros pasos
            </div>
            <h2 className="mt-4 text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-text sm:text-[32px]">
              Crea tu espacio financiero
            </h2>
            <p className="mt-2 text-sm leading-relaxed font-medium text-muted">
              Personaliza lo básico. Puedes cambiar todo esto después en Ajustes.
            </p>

            <div className="mt-7 space-y-5">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-bold tracking-wide text-muted">
                  ¿Cómo te llamas?
                </span>
                <input
                  className="field h-12 rounded-2xl text-[15px]"
                  placeholder="Tu nombre (opcional)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  autoComplete="given-name"
                />
              </label>

              <div>
                <span className="mb-1.5 block text-[12.5px] font-bold tracking-wide text-muted">
                  Moneda base
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {BASE_OPTIONS.map((opt) => {
                    const active = base === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setBase(opt.code)}
                        aria-pressed={active}
                        className={cn(
                          'focus-ring flex cursor-pointer flex-col items-start rounded-2xl border px-3.5 py-3 text-left transition-all',
                          active
                            ? 'border-primary bg-primary-soft shadow-[0_0_0_1px_var(--primary)]'
                            : 'border-border bg-surface-2 hover:bg-surface-3',
                        )}
                      >
                        <span
                          className={cn(
                            'text-lg leading-none font-extrabold',
                            active ? 'text-primary' : 'text-text',
                          )}
                        >
                          {opt.symbol}
                        </span>
                        <span className="mt-2 text-[13px] font-extrabold text-text">
                          {opt.code}
                        </span>
                        <span className="text-[11px] font-semibold text-muted">{opt.name}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs font-medium text-faint">
                  Es solo para mostrar tus totales. Igual puedes registrar cuentas en otras monedas.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <Button size="lg" className="w-full" onClick={() => start(false)}>
                  Empezar desde cero
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  className="w-full"
                  onClick={() => start(true)}
                >
                  <Sparkles className="h-4 w-4 text-primary" />
                  Explorar con datos de ejemplo
                </Button>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-surface-2 px-3.5 py-3 text-[12px] leading-relaxed font-semibold text-muted">
                {cloudEnabled ? (
                  <>
                    <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    Tus datos se guardarán en tu cuenta de Supabase y podrás entrar desde cualquier
                    dispositivo.
                  </>
                ) : (
                  <>
                    <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    Estás en modo local: tus datos se guardan solo en este dispositivo. Puedes
                    conectar Supabase cuando quieras.
                  </>
                )}
              </div>

              <p className="text-center text-[11px] font-semibold text-faint">
                Marea {APP_VERSION_LABEL} · {IS_BETA ? 'Fase beta' : 'Versión estable'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ArrowRight, Check, Cloud, Play, Smartphone, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Controls';
import { DEFAULT_CURRENCIES } from '../lib/constants';
import { cn } from '../lib/utils';
import { APP_CHANNEL_LABEL, APP_VERSION_LABEL } from '../lib/version';
import { useApp } from '../store/AppProvider';

const BASE_OPTIONS = DEFAULT_CURRENCIES.filter(({ code }) => ['USD', 'VES', 'EUR'].includes(code));

export function BrandPanel() {
  const { user } = useApp();
  const brand = (
    <Logo className="text-white" imgClassName="size-11 rounded-xl ring-1 ring-white/40" />
  );
  return (
    <div className="entry-brand">
      {user ? (
        brand
      ) : (
        <Link
          to="/"
          aria-label="Volver a la portada de Marea"
          className="focus-ring block w-fit rounded-xl"
        >
          {brand}
        </Link>
      )}
      <div className="hidden lg:block">
        <p className="font-extrabold tracking-[-0.055em]">
          Tus finanzas,
          <br />
          con rumbo.
        </p>
        <p className="mt-5 max-w-sm text-lg leading-relaxed font-medium text-balance">
          Organiza tus cuentas, gastos y metas en bolívares, dólares y más.
        </p>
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
    <main className="entry-layout">
      <BrandPanel />
      <div className="entry-form">
        <div className="mx-auto w-full max-w-[420px]">
          <h1 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Te damos la bienvenida
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed font-medium text-muted">
            Configura tu espacio en Marea para empezar.
          </p>
          <form
            className="mt-8 space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              start(false);
            }}
          >
            <Field label="¿Cómo te llamas?">
              <span className="relative block">
                <UserRound className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" />
                <input
                  className="field h-12 pl-11 text-base"
                  placeholder="Tu nombre (opcional)"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  autoComplete="given-name"
                />
              </span>
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-bold text-text">Moneda base</legend>
              <div className="grid grid-cols-3 gap-3">
                {BASE_OPTIONS.map((opt) => {
                  const active = base === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setBase(opt.code)}
                      aria-pressed={active}
                      className={cn(
                        'focus-ring relative flex min-w-0 cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors sm:p-4',
                        active
                          ? 'border-primary bg-primary-soft text-primary ring-1 ring-primary'
                          : 'border-border text-text hover:border-primary hover:bg-surface-2',
                      )}
                    >
                      {active && (
                        <Check
                          className="absolute top-2 right-2 size-4 rounded-full bg-primary p-0.5 text-primary-fg"
                          strokeWidth={3}
                        />
                      )}
                      <span className="text-xl leading-none font-extrabold">{opt.symbol}</span>
                      <span className="mt-3 text-sm font-extrabold">{opt.code}</span>
                      <span className="text-xs font-medium text-muted">
                        {opt.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed font-medium text-muted">
                Verás tus totales en esta moneda. Puedes cambiarla en Ajustes.
              </p>
            </fieldset>
            <div className="space-y-3">
              <Button type="submit" size="lg" className="w-full">
                Empezar desde cero <ArrowRight className="size-[18px]" />
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="w-full max-[359px]:px-2 max-[359px]:text-sm"
                onClick={() => start(true)}
              >
                <Play className="size-4 text-primary" />
                Explorar con datos de ejemplo
              </Button>
            </div>
          </form>
          <p className="mt-7 flex items-center justify-center gap-2 text-xs font-medium text-muted">
            {cloudEnabled ? (
              <>
                <Cloud className="size-4 shrink-0 text-primary" />
                Tus datos se sincronizan con tu cuenta.
              </>
            ) : (
              <>
                <Smartphone className="size-4 shrink-0 text-primary" />
                Tus datos se guardan solo en este dispositivo.
              </>
            )}
          </p>
          <p className="mt-3 text-center text-xs text-muted">
            Marea {APP_VERSION_LABEL} · {APP_CHANNEL_LABEL}
          </p>
        </div>
      </div>
    </main>
  );
}

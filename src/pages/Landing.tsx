import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CirclePlay,
  ReceiptText,
  Target,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AccountIcon, EmojiBadge } from '../components/AccountIcon';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { ProgressBar, Segmented } from '../components/ui/Controls';
import { ACCOUNT_TYPES, DEFAULT_CURRENCIES } from '../lib/constants';
import { convert, formatMoney, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import './landing.css';

const exampleCurrencies = DEFAULT_CURRENCIES.map((currency) =>
  currency.code === 'VES' ? { ...currency, usdRate: 950 } : currency,
);

const examples = {
  accounts: {
    headline: 'Patrimonio neto',
    description:
      'Mira cuánto tienes entre tus cuentas y tu efectivo. Prueba cambiar la moneda del total sin alterar los saldos originales.',
    rows: [
      { name: 'Banesco', amount: 142500, currency: 'VES', ...ACCOUNT_TYPES.bank },
      { name: 'Efectivo', amount: 85, currency: 'USD', ...ACCOUNT_TYPES.cash },
      { name: 'Fondo de ahorro', amount: 400, currency: 'USD', ...ACCOUNT_TYPES.savings },
    ],
  },
  expenses: {
    headline: 'Gastos del mes',
    description:
      'Registra cada gasto en la moneda en que pagaste y revisa cuánto llevas gastado en el mes.',
    rows: [
      { name: 'Mercado', amount: 59850, currency: 'VES', emoji: '🛒' },
      { name: 'Transporte', amount: 17100, currency: 'VES', emoji: '🚗' },
      { name: 'Internet', amount: 32, currency: 'USD', emoji: '💡' },
    ],
  },
  goals: {
    headline: 'Ahorro en metas',
    description:
      'Define cuánto necesitas en cada moneda y registra tus aportes para seguir el avance de cada meta.',
    rows: [
      { name: 'Emergencias', amount: 225, target: 300, currency: 'USD', emoji: '🛟' },
      { name: 'Viaje a Mérida', amount: 120, target: 400, currency: 'USD', emoji: '🏔️' },
      { name: 'Bicicleta', amount: 52250, target: 95000, currency: 'VES', emoji: '🚲' },
    ],
  },
};

const questions = (cloudEnabled: boolean) => [
  {
    question: '¿Cómo puedo planificar mis gastos?',
    answer:
      'Fija un presupuesto mensual para cada categoría. Marea te avisa cuando usas el 85 % del límite. También puedes anotar deudas, cobros y pagos recurrentes para recordar sus vencimientos.',
  },
  {
    question: '¿Tengo que conectar mi banco?',
    answer:
      'No. Agregas tus cuentas con su saldo inicial y registras los ingresos, gastos y transferencias a mano. Marea no te pide claves bancarias.',
  },
  {
    question: '¿Qué tasa usa Marea?',
    answer:
      'Puedes actualizar automáticamente las tasas oficiales del BCV para el dólar y el euro, o introducir tu propia tasa en Ajustes. Cada movimiento conserva su importe en la moneda de la cuenta.',
  },
  {
    question: '¿Puedo usar Marea en el teléfono?',
    answer:
      'Sí. Abre Marea en el navegador de tu teléfono y elige la opción de instalar la aplicación o añadirla a la pantalla de inicio.',
  },
  {
    question: '¿Dónde se guardan mis datos?',
    answer: cloudEnabled
      ? 'Con tu cuenta, los datos se sincronizan en la nube y se guarda una copia en el navegador de este dispositivo. Si compartes el equipo, cierra la sesión al terminar.'
      : 'En modo local, tus datos se guardan solo en este navegador. Antes de borrar sus datos o cambiar de dispositivo, exporta un respaldo desde Ajustes.',
  },
];

export default function Landing() {
  const { cloudEnabled } = useApp();
  const accessPath = cloudEnabled ? '/acceso' : '/empezar';
  const accessLabel = cloudEnabled ? 'Iniciar sesión' : 'Empezar';
  const startPath = cloudEnabled ? '/registro' : '/empezar';
  const startLabel = cloudEnabled ? 'Crear cuenta gratis' : 'Empezar gratis';

  const [feature, setFeature] = useState<keyof typeof examples>('accounts');
  const [base, setBase] = useState('USD');
  const otherCurrency = base === 'USD' ? 'VES' : 'USD';
  const example = examples[feature];
  const total = roundTo(
    example.rows.reduce(
      (sum, item) => sum + convert(item.amount, item.currency, base, exampleCurrencies),
      0,
    ),
  );

  return (
    <>
      <main className="bg-surface text-text">
        <header className="landing-hero">
          <div className="mx-auto flex max-w-7xl flex-col px-5 sm:px-10 md:min-h-[clamp(33rem,47vw,46rem)] lg:px-16">
            <nav
              aria-label="Principal"
              className="flex items-center justify-between gap-4 text-sm font-bold lg:text-[15px]"
            >
              <Logo
                className="text-white"
                imgClassName="size-10 rounded-xl ring-1 ring-white/40 sm:size-11"
              />
              <div className="hidden items-center gap-8 md:flex lg:gap-10">
                <a
                  href="#funciones"
                  className="focus-ring rounded-lg py-3 underline-offset-4 hover:underline"
                >
                  Funciones
                </a>
                <a
                  href="#preguntas"
                  className="focus-ring rounded-lg py-3 underline-offset-4 hover:underline"
                >
                  Preguntas frecuentes
                </a>
              </div>
              <Link
                to={accessPath}
                className="focus-ring inline-flex min-h-11 items-center rounded-xl border border-white/40 bg-white/10 px-4 transition-colors hover:bg-white/20 sm:px-5"
              >
                {accessLabel}
              </Link>
            </nav>
            <div className="flex flex-1 flex-col items-start justify-center pt-12 md:w-1/2 md:pt-8 md:pb-20">
              <h1 className="text-[clamp(2.75rem,12.8vw,4rem)] leading-[1.04] font-extrabold tracking-[-0.055em] md:text-[clamp(3.5rem,6.2vw,5.25rem)]">
                Tus finanzas, <br />
                con rumbo.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed font-medium text-pretty sm:text-lg md:max-w-[38vw] lg:text-xl xl:max-w-md">
                Organiza tus cuentas, gastos y ahorros en bolívares y dólares con Marea, una app
                pensada para Venezuela.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 max-[440px]:flex-col max-[440px]:items-start">
                <Link
                  to={startPath}
                  className="focus-ring inline-flex min-h-13 items-center justify-center gap-3 rounded-xl bg-white px-6 font-extrabold text-[var(--coast-blue)] transition-colors hover:bg-blue-50"
                >
                  {startLabel} <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
                <a
                  href="#funciones"
                  className="focus-ring inline-flex min-h-12 items-center gap-2 rounded-lg font-bold underline-offset-4 hover:underline"
                >
                  <CirclePlay aria-hidden="true" className="size-6" /> Ver cómo funciona
                </a>
              </div>
            </div>
          </div>
        </header>
        <section
          id="funciones"
          aria-labelledby="funciones-titulo"
          className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 sm:px-10 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-16 lg:py-24"
        >
          <div className="min-w-0">
            <h2
              id="funciones-titulo"
              className="text-[clamp(2rem,3.7vw,3.25rem)] leading-[1.12] font-extrabold tracking-[-0.05em]"
            >
              Cobras en dólares.
              <br /> Pagas en bolívares.
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed font-medium text-pretty text-muted sm:text-lg">
              {example.description}
            </p>
            <Segmented<keyof typeof examples>
              label="Funciones de ejemplo"
              panelId="ejemplo"
              className="mt-7 max-w-md"
              options={[
                {
                  value: 'accounts',
                  label: 'Cuentas',
                  icon: <Wallet aria-hidden="true" className="size-4" />,
                },
                {
                  value: 'expenses',
                  label: 'Gastos',
                  icon: <ReceiptText aria-hidden="true" className="size-4" />,
                },
                {
                  value: 'goals',
                  label: 'Metas',
                  icon: <Target aria-hidden="true" className="size-4" />,
                },
              ]}
              value={feature}
              onChange={setFeature}
            />
          </div>
          <div
            id="ejemplo"
            role="tabpanel"
            aria-labelledby={`ejemplo-${feature}`}
            className="card min-w-0 overflow-hidden shadow-[var(--shadow-pop)]"
          >
            <div className="bg-primary-soft p-5 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text">
                  {example.headline} · {base}
                </h3>
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => setBase(otherCurrency)}
                  aria-label={`Ver total en ${otherCurrency}`}
                >
                  <ArrowLeftRight aria-hidden="true" className="size-4" /> {otherCurrency}
                </Button>
              </div>
              <p
                aria-live="polite"
                aria-atomic="true"
                className="mt-1 text-3xl leading-tight font-extrabold tracking-[-0.045em] wrap-anywhere text-primary tabular-nums sm:text-4xl"
              >
                <span className="sr-only">
                  {example.headline} en {base}{' '}
                </span>
                {formatMoney(total, base, exampleCurrencies)}
              </p>
              <p className="mt-2 text-xs font-semibold text-muted">
                Datos de ejemplo · 1 USD ={' '}
                {formatMoney(convert(1, 'USD', 'VES', exampleCurrencies), 'VES', exampleCurrencies)}
              </p>
            </div>
            <ul className="divide-y divide-border/70 px-4 py-2 sm:px-7">
              {example.rows.map((row) => (
                <li key={row.name} className="flex items-center gap-3 py-3">
                  <span aria-hidden="true">
                    {'icon' in row ? (
                      <AccountIcon icon={row.icon} color={row.color} />
                    ) : (
                      <EmojiBadge emoji={row.emoji} color={ACCOUNT_TYPES.bank.color} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
                      <span className="font-bold">{row.name}</span>
                      <span className="font-extrabold wrap-anywhere tabular-nums">
                        {formatMoney(row.amount, row.currency, exampleCurrencies)}
                      </span>
                    </div>
                    {'target' in row ? (
                      <ProgressBar
                        className="mt-2"
                        value={(row.amount / row.target) * 100}
                        label={row.name}
                      />
                    ) : (
                      <p className="mt-0.5 text-xs font-medium text-muted">
                        {'label' in row && `${row.label} · `}
                        {row.currency}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="preguntas" aria-labelledby="preguntas-titulo" className="bg-bg">
          <div className="mx-auto max-w-3xl px-5 py-14 sm:px-10 sm:py-20">
            <h2
              id="preguntas-titulo"
              className="text-3xl font-extrabold tracking-tight sm:text-4xl"
            >
              Preguntas frecuentes
            </h2>
            <div className="mt-6 divide-y divide-border border-y border-border">
              {questions(cloudEnabled).map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 font-bold hover:text-primary sm:text-lg [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown
                      aria-hidden="true"
                      className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="max-w-prose pb-5 leading-relaxed font-medium text-muted">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
            <Link
              to={startPath}
              className="focus-ring mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-primary-fg transition-colors hover:bg-primary-hover"
            >
              {startLabel} <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-10 lg:px-16">
          <Logo />
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-muted">
            <Link
              to="/privacidad"
              className="focus-ring inline-flex min-h-11 items-center rounded-lg hover:text-primary"
            >
              Privacidad
            </Link>
            <Link
              to="/terminos"
              className="focus-ring inline-flex min-h-11 items-center rounded-lg hover:text-primary"
            >
              Términos
            </Link>
            <Link
              to={accessPath}
              className="focus-ring inline-flex min-h-11 items-center rounded-lg hover:text-primary"
            >
              {accessLabel}
            </Link>
            <a
              href="https://github.com/JavierAsh/marea-finanzas"
              className="focus-ring inline-flex min-h-11 items-center gap-1 rounded-lg hover:text-primary"
            >
              GitHub <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

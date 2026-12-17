import {
  BookOpen,
  Bug,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { cn } from '../lib/utils';
import { APP_CHANNEL_LABEL, APP_VERSION_LABEL } from '../lib/version';
import { useApp } from '../store/AppProvider';

interface FaqItem {
  q: string;
  a: string;
}

const SUPPORT_FAQS: FaqItem[] = [
  {
    q: '¿Cómo se actualizan las tasas USD, EUR y USDT?',
    a: 'Marea consulta ve.dolarapi.com para obtener la tasa oficial BCV del dólar y el euro, y la referencia paralelo para USDT. Puedes forzar una actualización en Ajustes → Tasas o activar la actualización automática cada 4 horas.',
  },
  {
    q: '¿Por qué mis saldos no coinciden si cambié la tasa del día?',
    a: 'Cada cuenta guarda su saldo real en su propia moneda (por ejemplo USD, VES o USDT). El Saldo total en Inicio solo convierte todas las cuentas a tu moneda de referencia usando las tasas configuradas.',
  },
  {
    q: '¿Cómo registro una compra hecha desde la Lista de compras?',
    a: 'Marca los productos que llevas en el carrito y toca "Registrar compra como gasto". Eliges la cuenta y categoría; Marea convierte el total si la cuenta está en otra moneda y crea el movimiento al instante.',
  },
  {
    q: '¿Cómo instalo Marea en iPhone o Android?',
    a: 'En iPhone abre Marea en Safari, toca el botón Compartir y selecciona "Añadir a pantalla de inicio". En Android/Chrome toca el menú y elige "Instalar aplicación".',
  },
  {
    q: '¿Dónde se guardan mis datos financieros?',
    a: 'En modo local permanecen únicamente en tu navegador. Si inicias sesión con correo o Google, se sincronizan cifrados en tu cuenta de Supabase protegidos con Row Level Security. También puedes exportar un respaldo JSON en Ajustes.',
  },
];

export default function Support() {
  const { state, cloudEnabled, toast } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [copied, setCopied] = useState(false);

  const diagnosticText = [
    `App: Marea ${APP_VERSION_LABEL} (${APP_CHANNEL_LABEL})`,
    `Modo: ${cloudEnabled ? 'Nube (Supabase)' : 'Local'}`,
    `Moneda base: ${state?.settings.baseCurrency ?? 'USD'}`,
    `Cuentas: ${state?.accounts.length ?? 0} · Movimientos: ${state?.transactions.length ?? 0} · Listas: ${state?.shoppingLists?.length ?? 0}`,
    `Pantalla: ${typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'N/A'}`,
  ].join('\n');

  const copyDiagnostic = async () => {
    try {
      await navigator.clipboard.writeText(diagnosticText);
      setCopied(true);
      toast('Resumen técnico copiado.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('No se pudo copiar automáticamente.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <LifeBuoy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-black tracking-tight text-text sm:text-2xl">
                Centro de soporte
              </h2>
              <p className="mt-1 max-w-2xl text-sm font-medium text-muted">
                Encuentra respuestas rápidas, reporta un fallo o comparte tu diagnóstico técnico sin
                exponer saldos ni datos personales.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/guide"
              className="focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-fg transition-colors hover:bg-primary-hover"
            >
              <BookOpen className="size-3.5" aria-hidden="true" />
              Manual y guía
            </Link>
            <Link
              to="/changelog"
              className="focus-ring inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 px-4 text-xs font-extrabold text-text transition-colors hover:border-border-strong"
            >
              Ver novedades ({APP_VERSION_LABEL})
            </Link>
          </div>
        </div>

        {/* Canales */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <a
            href="https://github.com/JavierAsh/marea-finanzas/issues/new/choose"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring group flex items-start gap-3 rounded-2xl border border-border bg-surface-2 p-4 transition-colors hover:border-primary/40 hover:bg-surface"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Bug className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-text">
                <span>Reportar fallo o idea</span>
                <ExternalLink className="h-3.5 w-3.5 text-faint group-hover:text-primary" />
              </div>
              <p className="mt-1 text-xs leading-relaxed font-medium text-muted">
                Abre un issue en GitHub para bugs visuales, bancos faltantes o sugerencias.
              </p>
            </div>
          </a>

          <a
            href="mailto:2007javiernunez@gmail.com?subject=Soporte%20Marea"
            className="focus-ring group flex items-start gap-3 rounded-2xl border border-border bg-surface-2 p-4 transition-colors hover:border-primary/40 hover:bg-surface"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-positive-soft text-positive">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-text">
                <span>Contacto directo</span>
                <ExternalLink className="h-3.5 w-3.5 text-faint group-hover:text-positive" />
              </div>
              <p className="mt-1 truncate text-xs leading-relaxed font-medium text-muted">
                2007javiernunez@gmail.com
              </p>
            </div>
          </a>

          <Link
            to="/settings"
            className="focus-ring group flex items-start gap-3 rounded-2xl border border-border bg-surface-2 p-4 transition-colors hover:border-primary/40 hover:bg-surface"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold text-text">Respaldos y cuenta</div>
              <p className="mt-1 text-xs leading-relaxed font-medium text-muted">
                Exporta o importa tu copia de seguridad JSON antes de hacer cambios grandes.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <HelpCircle className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-text">
              Preguntas frecuentes
            </h3>
            <p className="text-xs font-medium text-muted">
              Dudas comunes sobre tasas, bancos, listas de compras e instalación PWA.
            </p>
          </div>
        </div>

        <div className="divide-y divide-border/70 rounded-2xl border border-border bg-surface-2/60">
          {SUPPORT_FAQS.map((item, idx) => {
            const expanded = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenIndex(expanded ? null : idx)}
                  className="focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-[13.5px] font-extrabold text-text transition-colors hover:bg-surface-2"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted transition-transform',
                      expanded && 'rotate-180 text-primary',
                    )}
                  />
                </button>
                {expanded && (
                  <p className="px-4 pb-4 text-[13px] leading-relaxed font-medium text-muted">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Diagnóstico técnico */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-muted">
              <Smartphone className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-text">
                Resumen técnico para soporte
              </h3>
              <p className="text-xs font-medium text-muted">
                No incluye saldos, correos ni nombres de cuentas.
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void copyDiagnostic()}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-positive" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? 'Copiado' : 'Copiar resumen'}
          </Button>
        </div>

        <pre className="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface-2 p-4 font-mono text-xs leading-relaxed text-text">
          {diagnosticText}
        </pre>

        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-bold text-muted">
          <Link to="/privacidad" className="hover:text-primary hover:underline">
            Política de privacidad
          </Link>
          <Link to="/terminos" className="hover:text-primary hover:underline">
            Términos de servicio
          </Link>
        </div>
      </section>
    </div>
  );
}

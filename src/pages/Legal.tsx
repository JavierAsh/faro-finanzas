import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';

export type LegalKind = 'privacy' | 'terms';

export default function LegalPage({ kind }: { kind: LegalKind }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const isPrivacy = kind === 'privacy';

  return (
    <div className="min-h-dvh bg-bg text-text">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/" aria-label="Volver al inicio de Marea" className="focus-ring rounded-xl p-1">
            <Logo />
          </Link>
          <nav aria-label="Navegación legal" className="flex items-center gap-4 text-sm font-bold">
            <Link
              to="/privacidad"
              className={`focus-ring rounded-lg px-2 py-1.5 ${
                isPrivacy ? 'text-primary' : 'text-muted hover:text-text'
              }`}
            >
              Privacidad
            </Link>
            <Link
              to="/terminos"
              className={`focus-ring rounded-lg px-2 py-1.5 ${
                !isPrivacy ? 'text-primary' : 'text-muted hover:text-text'
              }`}
            >
              Términos
            </Link>
            <Link
              to="/"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 py-1.5 text-text hover:border-primary hover:text-primary"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="card p-6 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-primary uppercase">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {isPrivacy ? 'Privacidad y protección de datos' : 'Condiciones de uso'}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            {isPrivacy ? 'Política de privacidad' : 'Términos de servicio'}
          </h1>
          <p className="mt-2 text-sm font-medium text-muted">
            Última actualización: diciembre de 2026 · Marea
          </p>

          {isPrivacy ? (
            <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-muted">
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">1. Qué información guardamos</h2>
                <p>
                  Marea está diseñada para cuidar tu privacidad financiera. Según cómo uses la
                  aplicación, tus datos se almacenan así:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-text">Modo local (sin cuenta):</strong> tus cuentas,
                    movimientos, presupuestos, metas y deudas se guardan únicamente en el navegador
                    de tu dispositivo (<code className="font-mono text-xs">localStorage</code>).
                  </li>
                  <li>
                    <strong className="text-text">Modo nube (con cuenta):</strong> si creas una
                    cuenta o inicias sesión con correo o Google, guardamos tu estado financiero en
                    tu registro privado dentro de Supabase (
                    <code className="font-mono text-xs">marea_states</code>), protegido con
                    políticas de seguridad a nivel de fila (RLS) para que solo tú puedas leerlo y
                    modificarlo.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">
                  2. Inicio de sesión con Google (OAuth)
                </h2>
                <p>
                  Cuando eliges <strong>Continuar con Google</strong>, la autenticación se realiza
                  mediante Supabase Auth y Google OAuth 2.0. Marea únicamente solicita los alcances
                  básicos de identidad (<code className="font-mono text-xs">openid</code>,{' '}
                  <code className="font-mono text-xs">email</code> y{' '}
                  <code className="font-mono text-xs">profile</code>) para identificar tu cuenta y
                  mostrar tu nombre o correo en la aplicación. No solicitamos acceso a tu correo de
                  Gmail, Google Drive, calendario ni contactos.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">
                  3. Servicios externos y tasas de cambio
                </h2>
                <p>
                  Si utilizas la actualización automática de tasas oficiales del BCV, la aplicación
                  consulta la API pública de{' '}
                  <code className="font-mono text-xs">ve.dolarapi.com</code> sin enviar datos
                  personales ni información financiera de tu cuenta. Marea no incluye publicidad,
                  rastreadores de terceros ni vende o comparte tus datos con terceros.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">
                  4. Control, exportación y eliminación
                </h2>
                <p>
                  En todo momento puedes exportar un respaldo completo en formato JSON o reiniciar
                  tus datos desde la sección <strong>Ajustes</strong>. Si deseas eliminar por
                  completo tu cuenta de autenticación y los registros asociados, escribe a{' '}
                  <a
                    href="mailto:2007javiernunez@gmail.com"
                    className="font-bold text-primary underline-offset-2 hover:underline"
                  >
                    2007javiernunez@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          ) : (
            <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-muted">
              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">1. Uso de Marea</h2>
                <p>
                  Marea es una aplicación web gratuita y de código abierto (licencia MIT) orientada
                  a organizar finanzas personales en múltiples monedas. Al acceder o crear una
                  cuenta, aceptas estos términos de uso.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">
                  2. Carácter informativo (no es asesoría financiera)
                </h2>
                <p>
                  La información, cálculos, reportes y tasas de cambio (incluidas las referencias
                  obtenidas de <code className="font-mono text-xs">ve.dolarapi.com</code>) son
                  únicamente informativos y de apoyo personal. Marea no ofrece asesoría financiera,
                  contable, fiscal ni legal, y no se conecta directamente con entidades bancarias.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">3. Tu cuenta y respaldos</h2>
                <p>
                  Eres responsable de la seguridad de tu dispositivo y de las credenciales de tu
                  cuenta (correo/contraseña o acceso mediante Google). En modo local, los datos
                  viven en el navegador y pueden perderse si limpias los datos del sitio, por lo que
                  recomendamos exportar respaldos periódicos desde <strong>Ajustes</strong>.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-lg font-extrabold text-text">4. Disponibilidad y licencia</h2>
                <p>
                  El software se ofrece “tal cual”, sin garantías de disponibilidad ininterrumpida
                  ni idoneidad para un propósito particular, conforme a la{' '}
                  <a
                    href="https://github.com/JavierAsh/marea-finanzas/blob/main/LICENSE"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-primary underline-offset-2 hover:underline"
                  >
                    licencia MIT
                  </a>
                  . Para consultas o soporte puedes escribir a{' '}
                  <a
                    href="mailto:2007javiernunez@gmail.com"
                    className="font-bold text-primary underline-offset-2 hover:underline"
                  >
                    2007javiernunez@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

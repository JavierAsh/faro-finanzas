import {
  ArrowRight,
  BarChart3,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Controls';
import { cn } from '../lib/utils';
import { APP_VERSION_LABEL, IS_BETA } from '../lib/version';
import { useApp } from '../store/AppProvider';
import { BrandPanel } from './Onboarding';

type Mode = 'signin' | 'signup';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.58v2.97h3.86c2.26-2.09 3.56-5.17 3.56-8.79z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.97c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.32A7.19 7.19 0 0 1 4.89 12c0-.8.14-1.58.38-2.32V6.59H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.41l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.73c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.59l3.98 3.09C6.22 6.84 8.87 4.73 12 4.73z"
      />
    </svg>
  );
}

export default function AuthPage() {
  const { signIn, signInWithGoogle, signUp } = useApp();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  // Si Supabase/Google redirige de vuelta con un error de OAuth, muéstralo y limpia la URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const oauthError =
      params.get('error_description') ??
      hash.get('error_description') ??
      params.get('error') ??
      hash.get('error');
    if (!oauthError) return;
    setError(
      `No se pudo completar el inicio de sesión con Google: ${oauthError.replace(/\+/g, ' ')}`,
    );
    params.delete('error');
    params.delete('error_description');
    params.delete('error_code');
    hash.delete('error');
    hash.delete('error_description');
    hash.delete('error_code');
    const query = params.toString();
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${hash.toString() ? `#${hash.toString()}` : ''}`,
    );
  }, []);

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setGoogleBusy(true);
    try {
      const err = await signInWithGoogle();
      if (err) {
        setError(err);
        setGoogleBusy(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
      setGoogleBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Escribe un correo válido.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        const err = await signIn(email, password);
        if (err) setError(err);
      } else {
        const res = await signUp(email, password);
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) {
          setInfo(
            '¡Cuenta creada! Revisa tu correo y confirma tu dirección para poder iniciar sesión.',
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  return (
    <div className="min-h-dvh bg-bg p-3 sm:p-5">
      <div className="mx-auto grid min-h-[calc(100dvh-1.5rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-surface shadow-[var(--shadow-card)] sm:min-h-[calc(100dvh-2.5rem)] lg:grid-cols-[1.05fr_1fr]">
        <BrandPanel
          title="Tu dinero, en orden y en la nube."
          subtitle="Marea sincroniza tus cuentas, presupuestos y deudas con Supabase para que los tengas siempre contigo."
          bullets={[
            {
              icon: <Cloud className="h-5 w-5" />,
              title: 'Sincronización segura',
              text: 'Tus datos viajan cifrados y solo tú puedes verlos gracias a las políticas RLS de Supabase.',
            },
            {
              icon: <Wallet className="h-5 w-5" />,
              title: 'Multidivisa de verdad',
              text: 'Bolívares, dólares, euros y USDT conviviendo con tasas de cambio al día.',
            },
            {
              icon: <BarChart3 className="h-5 w-5" />,
              title: 'Analíticas que ayudan',
              text: 'Descubre en qué gastas, cómo evoluciona tu patrimonio y cuánto puedes ahorrar.',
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
              <ShieldCheck className="h-3.5 w-3.5" />
              Acceso privado
            </div>
            <h2 className="mt-4 text-[28px] leading-tight font-extrabold tracking-[-0.03em] text-text sm:text-[32px]">
              {mode === 'signin' ? 'Entra a Marea' : 'Crea tu cuenta'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed font-medium text-muted">
              {mode === 'signin'
                ? 'Inicia sesión para ver tus finanzas desde cualquier dispositivo.'
                : 'Solo necesitas un correo y una contraseña. Tus finanzas te esperan dentro.'}
            </p>

            <div className="mt-6">
              <Segmented<Mode>
                value={mode}
                onChange={switchMode}
                options={[
                  { value: 'signin', label: 'Iniciar sesión' },
                  { value: 'signup', label: 'Crear cuenta' },
                ]}
              />
            </div>

            <div className="mt-5">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="w-full"
                onClick={handleGoogle}
                disabled={busy || googleBusy}
              >
                {googleBusy ? (
                  <>
                    <span className="h-4 w-4 animate-spinner rounded-full border-2 border-current border-t-transparent" />
                    Redirigiendo a Google…
                  </>
                ) : (
                  <>
                    <GoogleIcon />
                    Continuar con Google
                  </>
                )}
              </Button>
              <div className="my-5 flex items-center gap-3 text-[11px] font-bold tracking-wider text-faint uppercase">
                <span className="h-px flex-1 bg-border" />o con tu correo
                <span className="h-px flex-1 bg-border" />
              </div>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-bold tracking-wide text-muted">
                  Correo electrónico
                </span>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    className="field h-12 rounded-2xl pl-10 text-[15px]"
                    placeholder="tu@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-bold tracking-wide text-muted">
                  Contraseña
                </span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    className="field h-12 rounded-2xl pr-11 pl-10 text-[15px]"
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="focus-ring absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-text"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {error && (
                <div className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger">
                  {error}
                </div>
              )}
              {info && (
                <div className="rounded-xl bg-primary-soft px-3.5 py-2.5 text-[13px] leading-relaxed font-bold text-primary">
                  {info}
                </div>
              )}

              <Button type="submit" size="lg" className={cn('mt-1 w-full')} disabled={busy}>
                {busy ? (
                  <>
                    <span className="h-4 w-4 animate-spinner rounded-full border-2 border-current border-t-transparent" />
                    Procesando…
                  </>
                ) : (
                  <>
                    {mode === 'signin' ? 'Iniciar sesión' : 'Crear mi cuenta'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs leading-relaxed font-medium text-faint">
              {mode === 'signin' ? (
                <>
                  ¿No tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="cursor-pointer font-bold text-primary underline-offset-2 hover:underline"
                  >
                    Créala gratis
                  </button>
                </>
              ) : (
                <>
                  ¿Ya tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="cursor-pointer font-bold text-primary underline-offset-2 hover:underline"
                  >
                    Inicia sesión
                  </button>
                </>
              )}
            </p>

            <div className="mt-6 flex items-start gap-2 rounded-2xl bg-surface-2 px-3.5 py-3 text-[12px] leading-relaxed font-semibold text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Marea guarda un documento privado por usuario en Supabase. Solo tu cuenta puede leerlo
              o modificarlo.
            </div>

            <p className="mt-5 text-center text-[11px] font-semibold text-faint">
              Marea {APP_VERSION_LABEL} · {IS_BETA ? 'Fase beta' : 'Versión estable'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

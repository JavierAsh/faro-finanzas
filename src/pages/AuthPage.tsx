import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useMatch, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Controls';
import { authCallbackError } from '../lib/supabase';
import { APP_CHANNEL_LABEL, APP_VERSION_LABEL } from '../lib/version';
import { useApp } from '../store/AppProvider';
import { BrandPanel } from './Onboarding';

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
  const emailRef = useRef<HTMLInputElement>(null);
  const signupPage = useMatch('/registro');
  const signinPage = useMatch('/acceso');
  const navigate = useNavigate();
  const [inlineSignup, setInlineSignup] = useState(false);
  const mode = signupPage || (!signinPage && inlineSignup) ? 'signup' : 'signin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const pending = busy || googleBusy;

  // Muestra el error de acceso una vez y elimina sus parámetros.
  useEffect(() => {
    const message = authCallbackError(window.location.search, window.location.hash);
    if (!message) return;
    setError(message);
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    for (const key of ['error', 'error_description', 'error_code']) {
      params.delete(key);
      hash.delete(key);
    }
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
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
          setInfo('Revisa tu correo y sigue el enlace para confirmar tu cuenta.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    // En un enlace privado, conserva el destino y sus filtros al alternar el formulario.
    if (signinPage || signupPage) {
      navigate(mode === 'signin' ? '/registro' : '/acceso', { replace: true });
    } else {
      setInlineSignup(!inlineSignup);
    }
    setShowPass(false);
    setError(null);
    setInfo(null);
    emailRef.current?.focus();
  };

  return (
    <main className="entry-layout">
      <BrandPanel />
      <div className="entry-form">
        <div className="mx-auto w-full max-w-[420px]">
          <h1
            className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
            aria-live="polite"
          >
            {mode === 'signin' ? 'Entra a Marea' : 'Crea tu cuenta'}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            {mode === 'signin'
              ? 'Inicia sesión para ver tus cuentas y movimientos.'
              : 'Consulta tus finanzas desde cualquier dispositivo.'}
          </p>

          <Button
            variant="secondary"
            size="lg"
            className="mt-7 w-full"
            onClick={handleGoogle}
            disabled={pending}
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
          <div className="my-5 flex items-center gap-3 text-xs font-medium text-muted">
            <span className="h-px flex-1 bg-border" />o con tu correo
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-5">
            <Field label="Correo electrónico">
              <span className="relative block">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  ref={emailRef}
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  className="field h-12 pl-11 text-base"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </span>
            </Field>

            <div className="relative">
              <Field label="Contraseña">
                <span className="relative block">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    className="field h-12 pr-12 pl-11 text-base"
                    placeholder={mode === 'signin' ? 'Tu contraseña' : 'Mínimo 6 caracteres'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </span>
              </Field>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1 bottom-1"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-semibold wrap-anywhere text-danger"
              >
                {error}
              </div>
            )}
            {info && (
              <div
                role="status"
                className="rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary"
              >
                {info}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={pending}>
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

          <p className="mt-3 text-center text-sm text-muted">
            {mode === 'signin' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
            <button
              type="button"
              disabled={pending}
              onClick={switchMode}
              className="focus-ring min-h-11 cursor-pointer rounded-lg font-bold text-primary underline-offset-2 hover:underline disabled:cursor-default disabled:opacity-50"
            >
              {mode === 'signin' ? 'Créala gratis' : 'Inicia sesión'}
            </button>
          </p>

          <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            Solo tú puedes ver tus datos financieros.
          </p>
          <p className="mt-2 flex items-center justify-center gap-3 text-xs text-muted">
            <Link to="/privacidad" className="focus-ring rounded px-1 py-0.5 hover:text-primary">
              Privacidad
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terminos" className="focus-ring rounded px-1 py-0.5 hover:text-primary">
              Términos
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-muted">
            Marea {APP_VERSION_LABEL} · {APP_CHANNEL_LABEL}
          </p>
        </div>
      </div>
    </main>
  );
}

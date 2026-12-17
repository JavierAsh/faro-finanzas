import { CloudOff, Compass, Home } from 'lucide-react';
import { lazy, useLayoutEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { Button } from './components/ui/Button';
import { SplashScreen, ToastViewport } from './components/ui/Feedback';
import { authCallbackError } from './lib/supabase';
import AuthPage from './pages/AuthPage';
import Landing from './pages/Landing';
import LegalPage from './pages/Legal';
import Onboarding from './pages/Onboarding';
import { AppProvider, useApp } from './store/AppProvider';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Accounts = lazy(() => import('./pages/Accounts'));
const Budgets = lazy(() => import('./pages/Budgets'));
const Goals = lazy(() => import('./pages/Goals'));
const Debts = lazy(() => import('./pages/Debts'));
const CasheaPage = lazy(() => import('./pages/Cashea'));
const WarrantiesPage = lazy(() => import('./pages/Warranties'));
const Analytics = lazy(() => import('./pages/Analytics'));
const RecurringPage = lazy(() => import('./pages/Recurring'));
const ShoppingListPage = lazy(() => import('./pages/ShoppingList'));
const Categories = lazy(() => import('./pages/Categories'));
const Settings = lazy(() => import('./pages/Settings'));
const GuidePage = lazy(() => import('./pages/Guide'));
const ChangelogPage = lazy(() => import('./pages/Changelog'));
const SupportPage = lazy(() => import('./pages/Support'));

function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-3 text-xl font-extrabold text-text">Esta página no existe</h2>
      <p className="mt-1 text-sm font-medium text-muted">
        Puede que el enlace esté mal o que la pantalla se haya movido.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-fg"
      >
        <Home className="h-4 w-4" />
        Volver al inicio
      </Link>
    </div>
  );
}

function CloudErrorScreen() {
  const { cloudLoadError, retryLoad, signOut } = useApp();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <div className="card w-full max-w-md p-6 text-center sm:p-8">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-soft text-amber">
          <CloudOff className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-text">No pudimos cargar tus datos</h1>
        <p className="mt-2 text-sm leading-relaxed font-medium text-muted">
          {cloudLoadError ??
            'Hubo un problema al conectar con Supabase. Revisa tu conexión e inténtalo de nuevo.'}
        </p>
        <p className="mt-2 text-[12px] leading-relaxed font-medium text-faint">
          Para evitar sobrescribir tu información, no te dejamos continuar sin cargarla primero.
          Revisa que hayas ejecutado <code className="font-mono">supabase/schema.sql</code> en tu
          proyecto.
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Button variant="secondary" className="h-11 flex-1" onClick={() => void signOut()}>
            Cerrar sesión
          </Button>
          <Button className="h-11 flex-1" onClick={retryLoad}>
            Reintentar
          </Button>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { state, loading, cloudEnabled, user, authReady, cloudLoadError } = useApp();
  const { pathname, hash, search } = useLocation();
  const waiting = loading || (cloudEnabled && !authReady);
  const visitor = cloudEnabled ? !user : !state;

  useLayoutEffect(() => {
    if (waiting || !visitor) return;
    const section = pathname === '/' && hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [waiting, visitor, pathname, hash]);

  if (pathname === '/privacidad') {
    return <LegalPage key="privacy" kind="privacy" />;
  }
  if (pathname === '/terminos') {
    return <LegalPage key="terms" kind="terms" />;
  }

  if (waiting) {
    return <SplashScreen />;
  }

  if (visitor && pathname === '/') {
    // Los errores de acceso vuelven al origen, donde ahora vive la portada.
    if (cloudEnabled && authCallbackError(search, hash)) {
      return <Navigate to={{ pathname: '/acceso', search, hash }} replace />;
    }
    return <Landing />;
  }

  if (cloudEnabled && !user) {
    return (
      <>
        <AuthPage />
        <ToastViewport />
      </>
    );
  }

  if (!state) {
    if (cloudEnabled && cloudLoadError) {
      return (
        <>
          <CloudErrorScreen />
          <ToastViewport />
        </>
      );
    }
    return (
      <>
        <Onboarding />
        <ToastViewport />
      </>
    );
  }

  return (
    <>
      <Routes>
        <Route path="acceso" element={<Navigate to="/" replace />} />
        <Route path="registro" element={<Navigate to="/" replace />} />
        <Route path="empezar" element={<Navigate to="/" replace />} />
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="budgets" element={<Budgets />} />
          <Route path="goals" element={<Goals />} />
          <Route path="debts" element={<Debts />} />
          <Route path="cashea" element={<CasheaPage />} />
          <Route path="warranties" element={<WarrantiesPage />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="recurring" element={<RecurringPage />} />
          <Route path="shopping" element={<ShoppingListPage />} />
          <Route path="categories" element={<Categories />} />
          <Route path="settings" element={<Settings />} />
          <Route path="guide" element={<GuidePage />} />
          <Route path="changelog" element={<ChangelogPage />} />
          <Route path="support" element={<SupportPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <ToastViewport />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

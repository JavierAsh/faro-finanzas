import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudOff,
  Info,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Settings,
  Smartphone,
} from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router-dom';
import { type AlertItem, alertsFor } from '../../lib/finance';
import {
  findNavMeta,
  MORE_PATHS,
  NAV_MAIN,
  NAV_MOBILE_MORE,
  NAV_SETTINGS,
  type NavItem,
} from '../../lib/nav';
import { cn, convert, formatRate, initials } from '../../lib/utils';
import { APP_VERSION_LABEL, IS_BETA } from '../../lib/version';
import { useApp } from '../../store/AppProvider';
import type { Transaction } from '../../types';
import { Logo } from '../Logo';
import { TransactionModal } from '../TransactionModal';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export interface ShellContext {
  openTransaction: (tx?: Transaction) => void;
}

export function useShell(): ShellContext {
  return useOutletContext<ShellContext>();
}

/* ------------------------------- Sidebar ------------------------------- */

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'focus-ring group flex h-11 items-center gap-3.5 rounded-xl px-3.5 text-sm font-semibold transition-colors',
          isActive
            ? 'bg-primary-soft font-extrabold text-primary'
            : 'text-muted hover:bg-surface-2 hover:text-text',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="size-5 shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function Sidebar() {
  const { state, cloudEnabled, syncStatus, lastSyncedAt, syncNow, user } = useApp();
  const navigate = useNavigate();
  if (!state) return null;

  const isSyncing = syncStatus === 'syncing';
  let statusLabel = 'Modo local';
  let statusSub = 'Solo en este dispositivo';
  let statusColor = 'bg-faint';
  let StatusIcon = Smartphone;
  if (cloudEnabled) {
    if (syncStatus === 'synced') {
      statusLabel = 'Nube al día';
      statusSub = lastSyncedAt
        ? `Sincronizado ${new Date(lastSyncedAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}`
        : 'Todo guardado';
      statusColor = 'bg-primary';
      StatusIcon = Cloud;
    } else if (syncStatus === 'syncing') {
      statusLabel = 'Sincronizando…';
      statusSub = 'Guardando en Supabase';
      statusColor = 'bg-amber';
      StatusIcon = RefreshCw;
    } else if (syncStatus === 'error') {
      statusLabel = 'Sin sincronizar';
      statusSub = 'Toca para reintentar';
      statusColor = 'bg-danger';
      StatusIcon = CloudOff;
    } else {
      statusLabel = 'Conectado';
      statusSub = user?.email ?? 'Supabase';
      statusColor = 'bg-info';
      StatusIcon = Cloud;
    }
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex items-center justify-between gap-2 px-6 py-5">
        <Logo />
        <Link
          to="/changelog"
          title={`Versión ${APP_VERSION_LABEL} — Ver novedades`}
          className="focus-ring rounded-md bg-surface-2 px-2 py-1 text-[11px] font-bold text-muted transition-colors hover:bg-primary-soft hover:text-primary"
        >
          {IS_BETA ? 'Beta' : APP_VERSION_LABEL}
        </Link>
      </div>

      <nav
        aria-label="Principal"
        className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 pb-4"
      >
        {[
          { label: 'General', items: NAV_MAIN.slice(0, 3) },
          { label: 'Planificación', items: NAV_MAIN.slice(3) },
          { label: 'Preferencias', items: NAV_SETTINGS },
        ].map(({ label, items }) => (
          <div key={label}>
            <div className="mb-2 px-3.5 text-xs font-semibold text-faint">{label}</div>
            <div className="space-y-1">
              {items.map((item) => (
                <SidebarLink key={item.to} item={item} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-2.5 border-t border-border px-4 py-5">
        <button
          type="button"
          onClick={() => {
            void syncNow();
          }}
          disabled={!cloudEnabled}
          className={cn(
            'focus-ring flex w-full items-center gap-2.5 rounded-xl bg-surface-2 px-2.5 py-2.5 text-left transition-colors',
            cloudEnabled ? 'cursor-pointer hover:bg-surface-3' : 'cursor-default',
          )}
          title={
            cloudEnabled
              ? 'Sincronizar ahora'
              : 'Modo local: los datos se guardan en este dispositivo'
          }
        >
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface">
            <StatusIcon className={cn('h-4 w-4 text-muted', isSyncing && 'animate-spin')} />
            <span
              className={cn(
                'absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface-2',
                statusColor,
              )}
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-extrabold text-text">
              {statusLabel}
            </span>
            <span className="block truncate text-[11px] font-semibold text-muted">{statusSub}</span>
          </span>
        </button>

        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-extrabold text-primary">
            {initials(state.profile.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-extrabold text-text">
              {state.profile.name || 'Mi espacio'}
            </div>
            <div className="truncate text-[11px] font-semibold text-muted">
              {user?.email ?? 'Finanzas personales'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Ir a ajustes"
            className="focus-ring flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------- Topbar ------------------------------- */

function AlertRow({ alert, onNavigate }: { alert: AlertItem; onNavigate: () => void }) {
  const iconCls =
    alert.tone === 'danger'
      ? 'bg-danger-soft text-danger'
      : alert.tone === 'warning'
        ? 'bg-amber-soft text-amber'
        : 'bg-info-soft text-info';
  const Icon = alert.tone === 'info' ? Info : AlertTriangle;
  return (
    <button
      type="button"
      onClick={onNavigate}
      className="focus-ring flex w-full cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2"
    >
      <span
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          iconCls,
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] leading-snug font-bold text-text">{alert.title}</span>
        <span className="mt-0.5 block text-[11.5px] leading-snug font-medium text-muted">
          {alert.subtitle}
        </span>
      </span>
    </button>
  );
}

function Topbar({ onNewTransaction }: { onNewTransaction: () => void }) {
  const { state, refreshRates, syncStatus, syncError, syncNow, cloudEnabled } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const meta = findNavMeta(location.pathname);
  const isHome = location.pathname === '/';
  const [bellOpen, setBellOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const alerts = useMemo(() => (state ? alertsFor(state) : []), [state]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    if (!bellOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBellOpen(false);
        bellRef.current?.querySelector('button')?.focus();
      }
    };
    const onFocus = (event: FocusEvent) => {
      if (!bellRef.current?.contains(event.target as Node)) setBellOpen(false);
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, [bellOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: cerrar el popover al cambiar de ruta
  useEffect(() => {
    setBellOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const originalTitle = document.title;
    document.title = `${meta.title} · Marea`;
    return () => {
      document.title = originalTitle;
    };
  }, [meta.title]);

  if (!state) return null;

  const ves = state.settings.currencies.find((c) => c.code === 'VES' && c.enabled);
  const today = new Date();
  const firstName = state.profile.name.trim().split(' ')[0];
  const greeting =
    firstName && state.profile.name !== 'Mis finanzas' ? `Hola, ${firstName}` : 'Mis finanzas';
  const usdToVes = ves ? convert(1, 'USD', 'VES', state.settings.currencies) : null;

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshRates();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-bg pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex min-h-[68px] max-w-[1360px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:min-h-24 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo className="lg:hidden" compact imgClassName="size-8 shrink-0 sm:size-9" />
          <div className="min-w-0">
            <h1 className="truncate text-xl leading-tight font-extrabold tracking-tight text-text lg:text-[28px]">
              {isHome ? greeting : meta.title}
            </h1>
            {isHome ? (
              <p className="mt-1 truncate text-xs font-medium text-muted first-letter:uppercase lg:text-sm">
                <span className="hidden min-[460px]:inline">
                  {today.toLocaleDateString('es-VE', { weekday: 'long' })},{' '}
                </span>
                {today.toLocaleDateString('es-VE', {
                  day: 'numeric',
                  month: 'long',
                })}
              </p>
            ) : (
              <p className="mt-1 hidden text-sm font-medium text-muted xl:block">
                {meta.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {ves && usdToVes && (
            <button
              type="button"
              onClick={handleRefresh}
              title="Actualizar tasa oficial (BCV)"
              aria-label={`Actualizar tasa oficial. 1 USD equivale a ${formatRate(usdToVes)} ${ves.code}`}
              disabled={refreshing}
              className={cn(
                'focus-ring h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-2 text-xs font-bold text-muted transition-colors hover:border-primary/40 hover:text-primary sm:gap-2 sm:px-3 sm:text-[13px]',
                isHome ? 'flex' : 'hidden sm:flex',
              )}
            >
              <span className="hidden sm:block">1 USD =</span>
              <span className="text-text">
                {ves.symbol} {formatRate(usdToVes)}
              </span>
              <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
            </button>
          )}

          <div className="relative" ref={bellRef}>
            <button
              type="button"
              aria-label={`Notificaciones${alerts.length ? ` (${alerts.length})` : ''}`}
              aria-expanded={bellOpen}
              onClick={() => setBellOpen((v) => !v)}
              className="focus-ring relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              <Bell className="h-[18px] w-[18px]" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white dark:text-bg ring-2 ring-bg">
                  {alerts.length > 9 ? '9+' : alerts.length}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="animate-pop-in absolute right-0 z-50 mt-2 w-[min(90vw,370px)] overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-pop)]">
                <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2">
                  <span className="text-[13px] font-extrabold text-text">Recordatorios</span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-bold text-muted">
                    {alerts.length}
                  </span>
                </div>
                {alerts.length === 0 ? (
                  <div className="flex flex-col items-center px-4 py-7 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                    <p className="mt-2.5 text-sm font-extrabold text-text">Todo en orden</p>
                    <p className="mt-0.5 text-xs font-medium text-muted">
                      No hay pagos recurrentes ni deudas por vencer.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[360px] space-y-0.5 overflow-y-auto">
                    {alerts.map((a) => (
                      <AlertRow
                        key={a.id}
                        alert={a}
                        onNavigate={() => {
                          setBellOpen(false);
                          navigate(a.to);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="hidden lg:block">
            <Button onClick={onNewTransaction}>
              <Plus className="h-4 w-4" strokeWidth={2.6} />
              Nuevo movimiento
            </Button>
          </div>
        </div>
      </div>

      {cloudEnabled && state && syncStatus === 'error' && (
        <div className="border-t border-amber/20 bg-amber-soft px-4 py-2 text-center text-[12.5px] font-semibold text-amber sm:px-6">
          {syncError ??
            'No se pudo conectar con la nube. Estás viendo los datos guardados en este dispositivo.'}{' '}
          <button
            type="button"
            onClick={() => void syncNow()}
            className="cursor-pointer font-extrabold underline underline-offset-2"
          >
            Reintentar sincronización
          </button>
        </div>
      )}
    </header>
  );
}

/* ------------------------------- Mobile nav ------------------------------- */

function MobileNav({
  onNewTransaction,
  onMore,
}: {
  onNewTransaction: () => void;
  onMore: () => void;
}) {
  const location = useLocation();
  const moreActive = MORE_PATHS.some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`),
  );

  const itemCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      'focus-ring flex h-full cursor-pointer flex-col items-center justify-center gap-1 text-[10.5px] font-bold transition-colors',
      isActive ? 'text-primary' : 'text-muted',
    );
  const HomeIcon = NAV_MAIN[0].icon;
  const MovesIcon = NAV_MAIN[1].icon;
  const AccountsIcon = NAV_MAIN[2].icon;

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-[62px] max-w-lg grid-cols-5 items-center px-2">
        <NavLink to="/" end className={itemCls}>
          {({ isActive }) => (
            <>
              <HomeIcon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.2 : 1.8} />
              <span>Inicio</span>
            </>
          )}
        </NavLink>
        <NavLink to="/transactions" className={itemCls}>
          {({ isActive }) => (
            <>
              <MovesIcon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.2 : 1.8} />
              <span>Movimientos</span>
            </>
          )}
        </NavLink>
        <div className="flex h-full items-center justify-center">
          <button
            type="button"
            onClick={onNewTransaction}
            aria-label="Nuevo movimiento"
            className="focus-ring -mt-7 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-fg shadow-[0_12px_26px_-8px_var(--primary)] ring-4 ring-bg transition-transform active:scale-95"
          >
            <Plus className="h-7 w-7" strokeWidth={2.6} />
          </button>
        </div>
        <NavLink to="/accounts" className={itemCls}>
          {({ isActive }) => (
            <>
              <AccountsIcon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.2 : 1.8} />
              <span>Cuentas</span>
            </>
          )}
        </NavLink>
        <button
          type="button"
          onClick={onMore}
          className={cn(itemCls({ isActive: moreActive }), 'w-full')}
        >
          <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={moreActive ? 2.4 : 2} />
          <span>Más</span>
        </button>
      </div>
    </nav>
  );
}

/* ------------------------------- More sheet ------------------------------- */

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Más"
      subtitle="Todo lo demás de tus finanzas."
      size="sm"
    >
      <div className="space-y-1.5 pb-1">
        {NAV_MOBILE_MORE.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className="focus-ring flex items-center gap-3.5 rounded-2xl px-2.5 py-3 transition-colors hover:bg-surface-2"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-text">
              <item.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-extrabold text-text">{item.label}</span>
              <span className="mt-0.5 block truncate text-xs font-medium text-muted">
                {item.description}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-faint" />
          </NavLink>
        ))}
      </div>
    </Modal>
  );
}

/* ------------------------------- AppShell ------------------------------- */

export function AppShell() {
  const { state } = useApp();
  const [txOpen, setTxOpen] = useState(false);
  const [txEditing, setTxEditing] = useState<Transaction | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  // biome-ignore lint/correctness/useExhaustiveDependencies: cerrar menú y hacer scroll al inicio en cada navegación
  useEffect(() => {
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const openTransaction = (tx?: Transaction) => {
    setTxEditing(tx ?? null);
    setTxOpen(true);
  };
  const closeTransaction = () => {
    setTxOpen(false);
    setTxEditing(null);
  };

  useEffect(() => {
    // Atajo de teclado: N para nuevo movimiento (fuera de inputs)
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable)
        return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      setTxEditing(null);
      setTxOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!state) return null;

  return (
    <div className="min-h-dvh bg-bg">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Saltar al contenido
      </a>
      <Sidebar />
      <div className="lg:pl-60">
        <Topbar onNewTransaction={() => openTransaction()} />
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1360px] px-4 pt-1 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:px-8 lg:pb-10"
        >
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center">
                <span className="h-6 w-6 animate-spinner rounded-full border-2 border-border border-t-primary" />
              </div>
            }
          >
            <Outlet context={{ openTransaction } satisfies ShellContext} />
          </Suspense>
        </main>
      </div>

      <MobileNav onNewTransaction={() => openTransaction()} onMore={() => setMoreOpen(true)} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <TransactionModal open={txOpen} onClose={closeTransaction} transaction={txEditing} />
    </div>
  );
}

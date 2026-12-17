import {
  AlertTriangle,
  Bell,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  HelpCircle,
  Info,
  Mic,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router-dom';
import { casheaSummary } from '../../lib/cashea';
import { type AlertItem, alertsFor } from '../../lib/finance';
import {
  findSectionGuide,
  getSectionTourSteps,
  isWelcomeTourSeen,
  loadSeenSectionGuides,
  markWelcomeTourSeen,
  saveSeenSectionGuides,
  type TourStep,
} from '../../lib/guide';
import {
  findNavMeta,
  MORE_PATHS,
  NAV_HELP,
  NAV_MOBILE_GROUPS,
  NAV_PLANNING,
  NAV_PRIMARY,
  NAV_SETTINGS,
  type NavItem,
} from '../../lib/nav';
import { cn, convert, formatRate, initials } from '../../lib/utils';
import { APP_VERSION_LABEL, IS_BETA } from '../../lib/version';
import { type TransactionInput, useApp } from '../../store/AppProvider';
import type { Transaction } from '../../types';
import { CasheaLogo } from '../CasheaLogo';
import { ConversionCalculatorModal } from '../ConversionCalculatorModal';
import { SpotlightTour } from '../GuideSystem';
import { Logo } from '../Logo';
import { TransactionModal } from '../TransactionModal';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { VoiceTransactionModal } from '../VoiceTransactionModal';

const SIDEBAR_COLLAPSED_KEY = 'marea:sidebar-collapsed';

export interface ShellContext {
  openTransaction: (tx?: Transaction, draft?: Partial<TransactionInput>) => void;
  openVoiceDictation: () => void;
  openCalculator: () => void;
  openWelcomeTour: () => void;
  resetSectionGuides: () => void;
}

export function useShell(): ShellContext {
  return useOutletContext<ShellContext>();
}

function loadSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}

function resolveSyncSummary({
  cloudEnabled,
  syncStatus,
  lastSyncedAt,
  userEmail,
}: {
  cloudEnabled: boolean;
  syncStatus: string;
  lastSyncedAt: string | null;
  userEmail?: string;
}) {
  const isSyncing = syncStatus === 'syncing';
  if (!cloudEnabled) {
    return {
      isSyncing,
      statusLabel: 'Modo local',
      statusSub: 'Solo en este dispositivo',
      shortLabel: 'Local',
      statusColor: 'bg-faint',
      StatusIcon: Smartphone,
    };
  }
  if (syncStatus === 'synced') {
    return {
      isSyncing,
      statusLabel: 'Nube al día',
      statusSub: lastSyncedAt
        ? `Sincronizado ${new Date(lastSyncedAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}`
        : 'Todo guardado',
      shortLabel: 'Al día',
      statusColor: 'bg-primary',
      StatusIcon: Cloud,
    };
  }
  if (syncStatus === 'syncing') {
    return {
      isSyncing,
      statusLabel: 'Sincronizando…',
      statusSub: 'Guardando en Supabase',
      shortLabel: 'Sync…',
      statusColor: 'bg-amber',
      StatusIcon: RefreshCw,
    };
  }
  if (syncStatus === 'error') {
    return {
      isSyncing,
      statusLabel: 'Sin sincronizar',
      statusSub: 'Toca para reintentar',
      shortLabel: 'Reintentar',
      statusColor: 'bg-danger',
      StatusIcon: CloudOff,
    };
  }
  return {
    isSyncing,
    statusLabel: 'Conectado',
    statusSub: userEmail ?? 'Supabase',
    shortLabel: 'Conectado',
    statusColor: 'bg-info',
    StatusIcon: Cloud,
  };
}

/* ------------------------------- Sidebar ------------------------------- */

function SidebarLink({
  item,
  collapsed,
  badge,
  badgeTone = 'warning',
}: {
  item: NavItem;
  collapsed?: boolean;
  badge?: number;
  badgeTone?: 'danger' | 'warning';
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'focus-ring group relative flex h-9.5 items-center rounded-xl text-[13.5px] font-semibold transition-colors',
          collapsed ? 'justify-center px-2' : 'gap-3 px-3',
          isActive
            ? 'bg-primary-soft font-extrabold text-primary'
            : 'text-muted hover:bg-surface-2 hover:text-text',
        )
      }
    >
      {({ isActive }) => (
        <>
          {item.to === '/cashea' ? (
            <CasheaLogo size="xs" />
          ) : (
            <Icon className="size-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
          )}
          {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
          {badge !== undefined && badge > 0 && (
            <span
              className={cn(
                'flex items-center justify-center rounded-full font-extrabold tabular-nums',
                collapsed
                  ? 'absolute top-1 right-1 h-4 min-w-4 px-1 text-[9.5px]'
                  : 'h-5 min-w-5 px-1.5 text-[10.5px]',
                badgeTone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-amber-soft text-amber',
              )}
            >
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

function Sidebar({
  collapsed,
  onToggleCollapse,
  casheaBadge,
  casheaBadgeTone,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  casheaBadge: number;
  casheaBadgeTone: 'danger' | 'warning';
}) {
  const { state, cloudEnabled, syncStatus, lastSyncedAt, syncNow, user } = useApp();
  const navigate = useNavigate();

  if (!state) return null;

  const { isSyncing, statusLabel, statusSub, statusColor, StatusIcon } = resolveSyncSummary({
    cloudEnabled,
    syncStatus,
    lastSyncedAt,
    userEmail: user?.email,
  });

  const guideItem = NAV_HELP[0];
  const secondaryHelp = NAV_HELP.slice(1);
  const showCasheaInSidebar = state.settings.showCasheaInSidebar !== false;
  const planningItems = showCasheaInSidebar
    ? NAV_PLANNING
    : NAV_PLANNING.filter((item) => item.to !== '/cashea');

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[78px]' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex items-center gap-2 py-4',
          collapsed ? 'flex-col px-2.5' : 'justify-between px-4',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Logo compact={collapsed} imgClassName={collapsed ? 'size-9' : undefined} />
          {!collapsed && (
            <Link
              to="/changelog"
              title={`Versión ${APP_VERSION_LABEL} — Ver novedades`}
              className="focus-ring rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-bold text-muted transition-colors hover:bg-primary-soft hover:text-primary"
            >
              {IS_BETA ? 'Beta' : APP_VERSION_LABEL}
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          className="focus-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav
        aria-label="Principal"
        className={cn(
          'no-scrollbar flex-1 space-y-3.5 overflow-y-auto pb-3',
          collapsed ? 'px-2.5' : 'px-3.5',
        )}
      >
        {[
          { label: 'Principal', items: NAV_PRIMARY },
          { label: 'Control y metas', items: planningItems },
          { label: 'Configuración', items: NAV_SETTINGS },
        ].map(({ label, items }) => (
          <div key={label}>
            {!collapsed && (
              <div className="mb-1 px-3 text-xs font-semibold text-faint">{label}</div>
            )}
            <div className="space-y-0.5">
              {items.map((item) => (
                <SidebarLink
                  key={item.to}
                  item={item}
                  collapsed={collapsed}
                  badge={item.to === '/cashea' ? casheaBadge : undefined}
                  badgeTone={casheaBadgeTone}
                />
              ))}
            </div>
          </div>
        ))}

        <div>
          {!collapsed && <div className="mb-1 px-3 text-xs font-semibold text-faint">Ayuda</div>}
          <div className="space-y-1">
            <SidebarLink item={guideItem} collapsed={collapsed} />
            {collapsed ? (
              secondaryHelp.map((item) => (
                <SidebarLink key={item.to} item={item} collapsed={collapsed} />
              ))
            ) : (
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {secondaryHelp.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'focus-ring flex h-8.5 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors',
                          isActive
                            ? 'bg-primary-soft font-extrabold text-primary'
                            : 'bg-surface-2/70 text-muted hover:bg-surface-2 hover:text-text',
                        )
                      }
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </nav>

      <div
        className={cn('space-y-2 border-t border-border py-3.5', collapsed ? 'px-2.5' : 'px-3.5')}
      >
        {cloudEnabled ? (
          <button
            type="button"
            data-tour="tour-rate-control"
            onClick={() => {
              void syncNow();
            }}
            className={cn(
              'focus-ring flex w-full cursor-pointer items-center rounded-xl bg-surface-2 py-2 text-left transition-colors hover:bg-surface-3',
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5',
            )}
            title={`${statusLabel} · Sincronizar ahora`}
            aria-label={`${statusLabel}. Sincronizar ahora`}
          >
            <span className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface">
              <StatusIcon className={cn('size-4 text-muted', isSyncing && 'animate-spin')} />
              <span
                className={cn(
                  'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-surface-2',
                  statusColor,
                )}
              />
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-extrabold text-text">
                  {statusLabel}
                </span>
                <span className="block truncate text-[10.5px] font-semibold text-muted">
                  {statusSub}
                </span>
              </span>
            )}
          </button>
        ) : (
          <div
            className={cn(
              'flex w-full items-center rounded-xl bg-surface-2 py-2 text-left',
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5',
            )}
            title="Modo local: los datos se guardan en este dispositivo"
          >
            <span className="relative flex size-8 shrink-0 items-center justify-center rounded-xl bg-surface">
              <StatusIcon className="size-4 text-muted" />
              <span
                className={cn(
                  'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-surface-2',
                  statusColor,
                )}
              />
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-extrabold text-text">
                  {statusLabel}
                </span>
                <span className="block truncate text-[10.5px] font-semibold text-muted">
                  {statusSub}
                </span>
              </span>
            )}
          </div>
        )}

        <div className={cn('flex items-center', collapsed ? 'justify-center' : 'gap-2.5 px-1')}>
          <div
            title={collapsed ? state.profile.name || 'Mi espacio' : undefined}
            className="flex size-8.5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold text-primary"
          >
            {initials(state.profile.name)}
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-extrabold text-text">
                  {state.profile.name || 'Mi espacio'}
                </div>
                <div className="truncate text-[10.5px] font-semibold text-muted">
                  {user?.email ?? 'Finanzas personales'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/settings')}
                aria-label="Ir a ajustes"
                className="focus-ring flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
              >
                <Settings className="size-4" />
              </button>
            </>
          )}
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

function Topbar({
  onNewTransaction,
  onOpenVoice,
  onOpenCalculator,
  onToggleGuide,
  guideActive,
}: {
  onNewTransaction: () => void;
  onOpenVoice: () => void;
  onOpenCalculator: () => void;
  onToggleGuide: () => void;
  guideActive: boolean;
}) {
  const { state, refreshRates, updateSettings, syncStatus, syncError, syncNow, cloudEnabled } =
    useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const meta = findNavMeta(location.pathname);
  const isHome = location.pathname === '/';
  const [bellOpen, setBellOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isMobileSm, setIsMobileSm] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );
  const bellRef = useRef<HTMLDivElement>(null);
  const rateRef = useRef<HTMLDivElement>(null);
  const mobileRateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobileSm(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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

  useEffect(() => {
    const isInsideRate = (target: Node | null) =>
      Boolean(
        target && (rateRef.current?.contains(target) || mobileRateRef.current?.contains(target)),
      );
    const onDocClick = (e: MouseEvent) => {
      if (!isInsideRate(e.target as Node)) setRateOpen(false);
    };
    if (!rateOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRateOpen(false);
      }
    };
    const onFocus = (event: FocusEvent) => {
      if (!isInsideRate(event.target as Node)) setRateOpen(false);
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, [rateOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: cerrar los popovers al cambiar de ruta
  useEffect(() => {
    setBellOpen(false);
    setRateOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const originalTitle = document.title;
    document.title = `${meta.title} · Marea`;
    return () => {
      document.title = originalTitle;
    };
  }, [meta.title]);

  if (!state) return null;

  const enabledCurrencies = state.settings.currencies.filter((c) => c.enabled);
  const vesEnabled = enabledCurrencies.some((c) => c.code === 'VES');
  const intlCurrencies = enabledCurrencies.filter((c) => c.code !== 'VES');
  const hasCode = (code?: string) =>
    Boolean(code && enabledCurrencies.some((c) => c.code === code));
  const restrictToVesPairs = vesEnabled && intlCurrencies.length > 0;

  const rateFrom = hasCode(state.settings.topbarRateFrom)
    ? (state.settings.topbarRateFrom as string)
    : hasCode('USD')
      ? 'USD'
      : enabledCurrencies[0]?.code;
  let rateTo =
    hasCode(state.settings.topbarRateTo) && state.settings.topbarRateTo !== rateFrom
      ? (state.settings.topbarRateTo as string)
      : hasCode('VES') && rateFrom !== 'VES'
        ? 'VES'
        : enabledCurrencies.find((c) => c.code !== rateFrom)?.code;

  if (restrictToVesPairs && rateFrom && rateTo) {
    if (rateFrom === 'VES' && rateTo === 'VES') {
      rateTo = intlCurrencies[0]?.code;
    } else if (rateFrom !== 'VES' && rateTo !== 'VES') {
      rateTo = 'VES';
    }
  }

  const toCurrency = enabledCurrencies.find((c) => c.code === rateTo);
  const pairRate =
    rateFrom && rateTo && enabledCurrencies.length >= 2
      ? convert(1, rateFrom, rateTo, state.settings.currencies)
      : null;

  const quickPairs = restrictToVesPairs
    ? intlCurrencies.map((c) => ({
        from: c.code,
        to: 'VES',
        label:
          c.code === 'USD' || c.code === 'EUR' ? `1 ${c.code} → Bs. (BCV)` : `1 ${c.code} → Bs.`,
      }))
    : [];

  const topbarToOptions = restrictToVesPairs
    ? rateFrom === 'VES'
      ? intlCurrencies
      : enabledCurrencies.filter((c) => c.code === 'VES')
    : enabledCurrencies;

  const today = new Date();
  const firstName = state.profile.name.trim().split(' ')[0];
  const greeting =
    firstName && state.profile.name !== 'Mis finanzas' ? `Hola, ${firstName}` : 'Mis finanzas';

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshRates();
    } finally {
      setRefreshing(false);
    }
  };

  const renderRatePopover = () => {
    if (!rateOpen || !toCurrency || !rateFrom || !rateTo || pairRate === null) return null;
    return (
      <div className="animate-pop-in absolute inset-x-3 top-full z-50 mt-1.5 max-h-[calc(100dvh-120px)] overflow-y-auto rounded-2xl border border-border bg-surface p-3 shadow-[var(--shadow-pop)] sm:inset-x-auto sm:right-0 sm:mt-2 sm:max-h-none sm:w-80 sm:overflow-hidden">
        <div className="flex items-center justify-between gap-2 pb-2">
          <span className="text-[12.5px] font-extrabold text-text">
            Conversión en fila superior
          </span>
          <button
            type="button"
            data-tour="tour-rate-control"
            onClick={() => {
              void handleRefresh();
            }}
            disabled={refreshing}
            className="focus-ring inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg bg-primary-soft px-2.5 py-1 text-[11px] font-extrabold text-primary transition-colors hover:bg-primary hover:text-primary-fg disabled:opacity-60 sm:min-h-7 sm:px-2"
          >
            <RefreshCw className={cn('size-3', refreshing && 'animate-spin')} aria-hidden="true" />
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-y border-border py-2.5">
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold text-muted">De</span>
            <select
              value={rateFrom}
              aria-label="Moneda origen en barra superior"
              onChange={(e) => {
                const nextFrom = e.target.value;
                const nextTo = restrictToVesPairs
                  ? nextFrom === 'VES'
                    ? rateTo && rateTo !== 'VES'
                      ? rateTo
                      : (intlCurrencies[0]?.code ?? 'USD')
                    : 'VES'
                  : nextFrom === rateTo
                    ? rateFrom
                    : rateTo;
                updateSettings({ topbarRateFrom: nextFrom, topbarRateTo: nextTo });
              }}
              className="field min-h-10 py-1 text-xs font-bold sm:h-8.5 sm:min-h-0"
            >
              {enabledCurrencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold text-muted">A</span>
            <select
              value={rateTo}
              aria-label="Moneda destino en barra superior"
              onChange={(e) => {
                const nextTo = e.target.value;
                const nextFrom = restrictToVesPairs
                  ? nextTo === 'VES'
                    ? rateFrom && rateFrom !== 'VES'
                      ? rateFrom
                      : (intlCurrencies[0]?.code ?? 'USD')
                    : 'VES'
                  : nextTo === rateFrom
                    ? rateTo
                    : rateFrom;
                updateSettings({ topbarRateFrom: nextFrom, topbarRateTo: nextTo });
              }}
              className="field min-h-10 py-1 text-xs font-bold sm:h-8.5 sm:min-h-0"
            >
              {topbarToOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </label>
        </div>

        {quickPairs.length > 0 && (
          <div className="mt-2 space-y-1">
            {quickPairs.map((pair) => {
              const selected = pair.from === rateFrom && pair.to === rateTo;
              const pairToCur = enabledCurrencies.find((c) => c.code === pair.to);
              const value = convert(1, pair.from, pair.to, state.settings.currencies);
              return (
                <button
                  key={`${pair.from}-${pair.to}`}
                  type="button"
                  onClick={() => {
                    updateSettings({
                      topbarRateFrom: pair.from,
                      topbarRateTo: pair.to,
                    });
                    setRateOpen(false);
                  }}
                  className={cn(
                    'focus-ring flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:min-h-0',
                    selected ? 'bg-primary-soft text-primary' : 'text-text hover:bg-surface-2',
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    {selected ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <span className="inline-block size-3.5" />
                    )}
                    {pair.label}
                  </span>
                  <span className="tabular-nums text-muted">
                    {pairToCur?.symbol} {formatRate(value)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-2 space-y-0.5 border-t border-border pt-2">
          <button
            type="button"
            data-tour="tour-rate-control"
            onClick={() => {
              setRateOpen(false);
              onOpenCalculator();
            }}
            className="focus-ring flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11.5px] font-bold text-text transition-colors hover:bg-surface-2 hover:text-primary sm:min-h-0"
          >
            <Calculator className="size-3.5 text-primary" aria-hidden="true" />
            Abrir calculadora de conversión →
          </button>
          <button
            type="button"
            data-tour="tour-rate-control"
            onClick={() => {
              setRateOpen(false);
              navigate('/settings#tasas');
            }}
            className="focus-ring flex min-h-10 w-full cursor-pointer items-center rounded-xl px-2.5 py-1.5 text-left text-[11.5px] font-bold text-primary transition-colors hover:bg-primary-soft sm:min-h-0"
          >
            Editar tasas manualmente en Ajustes →
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/60 bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-[60px] max-w-[1360px] items-center justify-between gap-2 px-3.5 py-2 sm:min-h-[68px] sm:px-6 sm:py-2.5 lg:min-h-24 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <Logo className="lg:hidden" compact imgClassName="size-8 shrink-0 sm:size-9" />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[16px] leading-tight font-extrabold tracking-tight text-text min-[360px]:text-[17px] sm:text-xl lg:text-[28px]">
                {isHome ? greeting : meta.title}
              </h1>
              {isHome ? (
                <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted first-letter:uppercase sm:mt-1 sm:text-xs lg:text-sm">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {toCurrency && rateFrom && rateTo && pairRate !== null && (
              <div className="relative" ref={rateRef}>
                <button
                  type="button"
                  data-tour="tour-rate-control"
                  onClick={() => {
                    setBellOpen(false);
                    setRateOpen((v) => !v);
                  }}
                  aria-expanded={rateOpen}
                  title="Elegir conversión visible o actualizar tasas"
                  aria-label={`Conversión visible: 1 ${rateFrom} equivale a ${formatRate(pairRate)} ${toCurrency.code}. Cambiar conversión`}
                  className="focus-ring hidden h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 text-[13px] font-bold text-muted transition-colors hover:border-primary/40 hover:text-primary sm:flex"
                >
                  <span>1 {rateFrom} =</span>
                  <span className="tabular-nums text-text">
                    {toCurrency.symbol} {formatRate(pairRate)}
                  </span>
                  <ChevronDown
                    className={cn('size-3.5 transition-transform', rateOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>

                {!isMobileSm && renderRatePopover()}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenVoice}
              aria-label="Dictar movimiento por voz"
              title="Dictar por voz (tecla V)"
              className="focus-ring flex size-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:border-primary/40 hover:text-primary lg:hidden"
            >
              <Mic className="size-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleGuide}
              aria-label="Abrir recorrido de esta sección"
              aria-pressed={guideActive}
              title="Ver recorrido paso a paso"
              className={cn(
                'focus-ring flex size-10 cursor-pointer items-center justify-center rounded-xl border transition-colors',
                guideActive
                  ? 'border-primary/40 bg-primary-soft text-primary'
                  : 'border-border bg-surface text-muted hover:bg-surface-2 hover:text-text',
              )}
            >
              <HelpCircle className="size-[18px]" aria-hidden="true" />
            </button>

            <div className="relative" ref={bellRef}>
              <button
                type="button"
                aria-label={`Notificaciones${alerts.length ? ` (${alerts.length})` : ''}`}
                aria-expanded={bellOpen}
                onClick={() => {
                  setRateOpen(false);
                  setBellOpen((v) => !v);
                }}
                className="focus-ring relative flex size-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-surface-2 hover:text-text"
              >
                <Bell className="h-[18px] w-[18px]" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white dark:text-bg ring-2 ring-bg">
                    {alerts.length > 9 ? '9+' : alerts.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="animate-pop-in fixed inset-x-3 top-[calc(env(safe-area-inset-top)+66px)] z-50 overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-pop)] sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96">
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
                        No hay pagos recurrentes, cuotas Cashea ni deudas por vencer.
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

            <div className="hidden items-center gap-2 lg:flex">
              <Button variant="secondary" onClick={onOpenVoice} title="Dictar por voz (tecla V)">
                <Mic className="size-4 text-primary" aria-hidden="true" />
                Dictar
              </Button>
              <Button data-tour="tour-new-tx" onClick={onNewTransaction}>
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

      {toCurrency && rateFrom && rateTo && pairRate !== null && (
        <div
          ref={mobileRateRef}
          className="relative flex items-center justify-between gap-2 border-b border-border/50 bg-surface/65 px-3.5 py-1.5 sm:hidden"
        >
          <span className="text-[11px] font-bold text-muted">Tasa de referencia</span>
          <button
            type="button"
            data-tour="tour-rate-control"
            onClick={() => {
              setBellOpen(false);
              setRateOpen((v) => !v);
            }}
            aria-expanded={rateOpen}
            aria-label={`Conversión visible: 1 ${rateFrom} equivale a ${formatRate(pairRate)} ${toCurrency.code}. Cambiar conversión`}
            className="focus-ring inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-bold text-muted transition-colors hover:border-primary/40 hover:text-primary"
          >
            <span>1 {rateFrom} =</span>
            <span className="tabular-nums text-text">
              {toCurrency.symbol} {formatRate(pairRate)}
            </span>
            <ChevronDown
              className={cn('size-3.5 transition-transform', rateOpen && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
          {isMobileSm && renderRatePopover()}
        </div>
      )}
    </>
  );
}

/* ------------------------------- Mobile nav ------------------------------- */

function MobileNav({
  onNewTransaction,
  onMore,
  moreOpen,
  casheaBadge = 0,
  casheaBadgeTone = 'warning',
}: {
  onNewTransaction: () => void;
  onMore: () => void;
  moreOpen: boolean;
  casheaBadge?: number;
  casheaBadgeTone?: 'danger' | 'warning';
}) {
  const location = useLocation();
  const moreActive = MORE_PATHS.some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`),
  );
  const moreHighlighted = moreActive || moreOpen;

  const itemCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      'focus-ring flex h-full min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-[10.5px] font-bold transition-colors',
      isActive ? 'text-primary' : 'text-muted hover:text-text',
    );
  const iconWrapCls = (active: boolean) =>
    cn(
      'relative flex items-center justify-center rounded-full px-3 py-0.5 transition-colors',
      active && 'bg-primary-soft',
    );
  const HomeIcon = NAV_PRIMARY[0].icon;
  const MovesIcon = NAV_PRIMARY[1].icon;
  const AccountsIcon = NAV_PRIMARY[2].icon;

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5 items-center px-1.5">
        <NavLink to="/" end className={itemCls}>
          {({ isActive }) => (
            <>
              <span className={iconWrapCls(isActive)}>
                <HomeIcon
                  className="h-[21px] w-[21px]"
                  strokeWidth={isActive ? 2.2 : 1.8}
                  aria-hidden="true"
                />
              </span>
              <span className="max-w-full truncate">Inicio</span>
            </>
          )}
        </NavLink>
        <NavLink to="/transactions" className={itemCls}>
          {({ isActive }) => (
            <>
              <span className={iconWrapCls(isActive)}>
                <MovesIcon
                  className="h-[21px] w-[21px]"
                  strokeWidth={isActive ? 2.2 : 1.8}
                  aria-hidden="true"
                />
              </span>
              <span className="max-w-full truncate">Movimientos</span>
            </>
          )}
        </NavLink>
        <div className="flex h-full items-center justify-center">
          <button
            type="button"
            data-tour="tour-new-tx"
            onClick={onNewTransaction}
            aria-label="Nuevo movimiento"
            className="focus-ring -mt-7 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-fg shadow-[0_12px_26px_-8px_var(--primary)] ring-4 ring-bg transition-transform active:scale-95"
          >
            <Plus className="h-7 w-7" strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
        <NavLink to="/accounts" className={itemCls}>
          {({ isActive }) => (
            <>
              <span className={iconWrapCls(isActive)}>
                <AccountsIcon
                  className="h-[21px] w-[21px]"
                  strokeWidth={isActive ? 2.2 : 1.8}
                  aria-hidden="true"
                />
              </span>
              <span className="max-w-full truncate">Cuentas</span>
            </>
          )}
        </NavLink>
        <button
          type="button"
          onClick={onMore}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className={cn(itemCls({ isActive: moreHighlighted }), 'w-full')}
        >
          <span className={iconWrapCls(moreHighlighted)}>
            <MoreHorizontal
              className="h-[21px] w-[21px]"
              strokeWidth={moreHighlighted ? 2.4 : 2}
              aria-hidden="true"
            />
            {casheaBadge > 0 && !moreHighlighted && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 right-1.5 size-2 rounded-full ring-2 ring-surface',
                  casheaBadgeTone === 'danger' ? 'bg-danger' : 'bg-amber',
                )}
              />
            )}
          </span>
          <span className="max-w-full truncate">Más</span>
        </button>
      </div>
    </nav>
  );
}

/* ------------------------------- More sheet ------------------------------- */

function MoreSheet({
  open,
  onClose,
  onOpenVoice,
  onOpenCalculator,
  showCashea,
  casheaBadge,
  casheaBadgeTone,
}: {
  open: boolean;
  onClose: () => void;
  onOpenVoice: () => void;
  onOpenCalculator: () => void;
  showCashea: boolean;
  casheaBadge: number;
  casheaBadgeTone: 'danger' | 'warning';
}) {
  const { state, setHideBalances, cloudEnabled, syncStatus, lastSyncedAt, syncNow, user, toast } =
    useApp();

  if (!state) return null;

  const hidden = state.settings.hideBalances;
  const sync = resolveSyncSummary({
    cloudEnabled,
    syncStatus,
    lastSyncedAt,
    userEmail: user?.email,
  });
  const SyncIcon = sync.StatusIcon;
  const financeItems = showCashea
    ? NAV_MOBILE_GROUPS[0].items
    : NAV_MOBILE_GROUPS[0].items.filter((item) => item.to !== '/cashea');

  const tileCls = (isActive: boolean) =>
    cn(
      'focus-ring relative flex min-h-[52px] items-center gap-2 rounded-2xl border px-2.5 py-2 text-left transition-colors min-[360px]:gap-2.5 min-[360px]:px-3',
      isActive
        ? 'border-primary/40 bg-primary-soft text-primary'
        : 'border-border/80 bg-surface-2/65 text-text hover:border-primary/30 hover:bg-surface-2',
    );

  return (
    <Modal open={open} onClose={onClose} title="Más" size="sm">
      <div className="space-y-3.5 pb-1">
        {/* Perfil y estado de sincronización */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface-2/65 p-2">
          <NavLink
            to="/settings#perfil"
            onClick={onClose}
            className="focus-ring flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors hover:bg-surface"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-extrabold text-primary">
              {initials(state.profile.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-extrabold text-text">
                {state.profile.name || 'Mi espacio'}
              </span>
              <span className="block truncate text-[11px] font-semibold text-muted">
                {user?.email ?? 'Ver perfil y datos'}
              </span>
            </span>
          </NavLink>
          {cloudEnabled ? (
            <button
              type="button"
              onClick={() => {
                void syncNow();
              }}
              aria-label={`${sync.statusLabel}. Sincronizar ahora`}
              className="focus-ring inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-[11.5px] font-bold text-text transition-colors hover:border-primary/40 hover:text-primary"
            >
              <span className={cn('size-2 rounded-full', sync.statusColor)} aria-hidden="true" />
              <SyncIcon
                className={cn('size-3.5 text-muted', sync.isSyncing && 'animate-spin')}
                aria-hidden="true"
              />
              <span>{sync.shortLabel}</span>
            </button>
          ) : (
            <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-[11px] font-bold text-muted">
              <Smartphone className="size-3.5" aria-hidden="true" />
              {sync.shortLabel}
            </span>
          )}
        </div>

        {/* Acciones rápidas en móvil */}
        <fieldset aria-label="Acciones rápidas" className="m-0 grid grid-cols-3 gap-2 border-0 p-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenVoice();
            }}
            aria-label="Dictar movimiento por voz"
            className="focus-ring flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-primary/25 bg-primary-soft/75 px-2 py-2 text-primary transition-colors hover:bg-primary-soft"
          >
            <Mic className="size-[18px]" aria-hidden="true" />
            <span className="text-[11.5px] font-extrabold">Dictar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCalculator();
            }}
            aria-label="Abrir calculadora de conversión"
            className="focus-ring flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-border/80 bg-surface-2/75 px-2 py-2 text-text transition-colors hover:border-primary/35 hover:bg-surface-2"
          >
            <Calculator className="size-[18px] text-primary" aria-hidden="true" />
            <span className="text-[11.5px] font-extrabold">Calculadora</span>
          </button>
          <button
            type="button"
            aria-pressed={hidden}
            aria-label={hidden ? 'Mostrar montos en pantalla' : 'Ocultar montos en pantalla'}
            onClick={() => {
              const next = !hidden;
              setHideBalances(next);
              toast(next ? 'Montos ocultados en pantalla.' : 'Montos visibles.', 'info');
            }}
            className={cn(
              'focus-ring flex min-h-[54px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 transition-colors',
              hidden
                ? 'border-primary/40 bg-primary-soft text-primary'
                : 'border-border/80 bg-surface-2/75 text-text hover:border-primary/35 hover:bg-surface-2',
            )}
          >
            {hidden ? (
              <EyeOff className="size-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="size-[18px] text-muted" aria-hidden="true" />
            )}
            <span className="text-[11.5px] font-extrabold">{hidden ? 'Mostrar' : 'Ocultar'}</span>
          </button>
        </fieldset>

        {/* Finanzas y control */}
        <section aria-labelledby="more-sections-heading">
          <h3
            id="more-sections-heading"
            className="mb-1.5 px-1 text-[11px] font-extrabold tracking-wider text-faint uppercase"
          >
            Finanzas y control
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {financeItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => tileCls(isActive)}
              >
                {({ isActive }) => (
                  <>
                    {item.to === '/cashea' ? (
                      <CasheaLogo size="sm" />
                    ) : (
                      <span
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-xl transition-colors min-[360px]:size-8',
                          isActive
                            ? 'bg-primary text-primary-fg'
                            : 'bg-surface text-text shadow-xs/40',
                        )}
                      >
                        <item.icon className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 text-[12px] leading-tight font-extrabold min-[360px]:text-[12.5px]">
                      {item.label}
                    </span>
                    {item.to === '/cashea' && casheaBadge > 0 && (
                      <span
                        className={cn(
                          'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums',
                          casheaBadgeTone === 'danger'
                            ? 'bg-danger-soft text-danger'
                            : 'bg-amber-soft text-amber',
                        )}
                      >
                        {casheaBadge > 9 ? '9+' : casheaBadge}
                        <span className="sr-only"> cuotas pendientes o vencidas</span>
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </section>

        {/* Cuenta, preferencias e invitación */}
        <section aria-labelledby="more-account-heading" className="space-y-2">
          <h3
            id="more-account-heading"
            className="px-1 text-[11px] font-extrabold tracking-wider text-faint uppercase"
          >
            Cuenta y ajustes
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {NAV_SETTINGS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => tileCls(isActive)}
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-xl transition-colors min-[360px]:size-8',
                        isActive
                          ? 'bg-primary text-primary-fg'
                          : 'bg-surface text-text shadow-xs/40',
                      )}
                    >
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 text-[12px] leading-tight font-extrabold min-[360px]:text-[12.5px]">
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <NavLink
            to="/settings#invitar"
            onClick={onClose}
            className="focus-ring flex min-h-12 items-center gap-3 rounded-2xl border border-primary/25 bg-primary-soft/45 px-3 py-2 transition-colors hover:border-primary/45 hover:bg-primary-soft/70"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg">
              <UserPlus className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-extrabold text-text">Invitar amigos</span>
              <span className="block truncate text-[11px] font-medium text-muted">
                Comparte Marea en un toque
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
          </NavLink>
        </section>

        {/* Ayuda y novedades */}
        <nav
          aria-label="Ayuda y novedades"
          className="grid grid-cols-3 gap-1.5 border-t border-border/70 pt-3"
        >
          {NAV_HELP.map((item) => {
            const isManual = item.to === '/guide';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'focus-ring flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-colors',
                    isActive
                      ? 'border-primary/35 bg-primary-soft font-extrabold text-primary'
                      : 'border-border/60 bg-surface-2/70 text-muted hover:bg-surface-2 hover:text-text',
                  )
                }
              >
                <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {isManual ? (
                    <>
                      Manual<span className="sr-only"> y guía</span>
                    </>
                  ) : (
                    item.label
                  )}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </Modal>
  );
}

/* ------------------------------- AppShell ------------------------------- */

export function AppShell() {
  const { state } = useApp();
  const [txOpen, setTxOpen] = useState(false);
  const [txEditing, setTxEditing] = useState<Transaction | null>(null);
  const [txDraft, setTxDraft] = useState<Partial<TransactionInput> | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(loadSidebarCollapsed);
  const tourSeqRef = useRef(0);
  const pendingHomeTourRef = useRef(false);
  const seenSectionsRef = useRef<Set<string>>(new Set(loadSeenSectionGuides()));
  const [activeTour, setActiveTour] = useState<{
    key: number;
    steps: TourStep[];
  } | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const currentGuide = useMemo(() => findSectionGuide(location.pathname), [location.pathname]);

  const openTour = useCallback((steps: TourStep[]) => {
    if (steps.length === 0) return;
    tourSeqRef.current += 1;
    setActiveTour({ key: tourSeqRef.current, steps });
  }, []);

  const closeTour = useCallback(() => {
    setActiveTour(null);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: cerrar menú y hacer scroll al inicio en cada navegación
  useEffect(() => {
    setMoreOpen(false);
    setActiveTour(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const hasLoadedState = Boolean(state);
  useEffect(() => {
    if (!hasLoadedState) return;
    if (location.search.includes('new=1')) return;
    if (document.querySelector('[data-modal-open="true"]')) return;

    const launchSteps = (steps: TourStep[], onLaunch: () => void) => {
      if (steps.length === 0) return undefined;
      return setTimeout(() => {
        if (!document.querySelector('[data-modal-open="true"]')) {
          onLaunch();
          openTour(steps);
        }
      }, 180);
    };

    if (location.pathname === '/') {
      if (pendingHomeTourRef.current || !isWelcomeTourSeen()) {
        const timer = launchSteps(getSectionTourSteps('/'), () => {
          pendingHomeTourRef.current = false;
          markWelcomeTourSeen(true);
          seenSectionsRef.current.add('home');
          saveSeenSectionGuides(Array.from(seenSectionsRef.current));
        });
        return () => {
          if (timer) clearTimeout(timer);
        };
      }
      return;
    }

    const guide = findSectionGuide(location.pathname);
    if (!guide || guide.autoTour === false) return;
    if (seenSectionsRef.current.has(guide.id)) return;

    const sectionSteps = getSectionTourSteps(location.pathname);
    if (sectionSteps.length === 0) return;

    const timer = launchSteps(sectionSteps, () => {
      seenSectionsRef.current.add(guide.id);
      saveSeenSectionGuides(Array.from(seenSectionsRef.current));
    });
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [hasLoadedState, location.pathname, location.search, openTour]);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0');
      } catch {
        // ignorar
      }
      return next;
    });
  };

  const openTransaction = useCallback((tx?: Transaction, draft?: Partial<TransactionInput>) => {
    setTxEditing(tx ?? null);
    setTxDraft(draft ?? null);
    setTxOpen(true);
  }, []);

  const closeTransaction = () => {
    setTxOpen(false);
    setTxEditing(null);
    setTxDraft(null);
  };

  const openVoiceDictation = useCallback(() => {
    setVoiceOpen(true);
  }, []);

  const openCalculator = useCallback(() => {
    setCalcOpen(true);
  }, []);

  const openWelcomeTour = useCallback(() => {
    markWelcomeTourSeen(true);
    if (location.pathname !== '/') {
      pendingHomeTourRef.current = true;
      navigate('/');
      return;
    }
    openTour(getSectionTourSteps('/'));
  }, [location.pathname, navigate, openTour]);

  const toggleCurrentGuide = () => {
    if (activeTour) {
      closeTour();
      return;
    }
    const sectionSteps = getSectionTourSteps(location.pathname);
    if (sectionSteps.length === 0) {
      openWelcomeTour();
      return;
    }
    if (currentGuide) {
      seenSectionsRef.current.add(currentGuide.id);
      saveSeenSectionGuides(Array.from(seenSectionsRef.current));
    }
    openTour(sectionSteps);
  };

  const resetSectionGuides = useCallback(() => {
    markWelcomeTourSeen(false);
    seenSectionsRef.current = new Set();
    saveSeenSectionGuides([]);
  }, []);

  useEffect(() => {
    // Atajos de teclado: N (nuevo movimiento) y V (dictar por voz) fuera de inputs
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== 'n' && key !== 'v') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable)
        return;
      if (document.querySelector('[data-modal-open="true"], [data-spotlight-tour="1"]')) return;
      e.preventDefault();
      if (key === 'v') {
        setVoiceOpen(true);
      } else {
        setTxEditing(null);
        setTxDraft(null);
        setTxOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const casheaStats = useMemo(
    () =>
      state
        ? casheaSummary(state.cashea, state.settings.currencies, state.settings.baseCurrency)
        : null,
    [state],
  );
  const casheaBadge = casheaStats ? casheaStats.overdueCount + casheaStats.dueSoonCount : 0;
  const casheaBadgeTone = casheaStats && casheaStats.overdueCount > 0 ? 'danger' : 'warning';
  const showCasheaInSidebar = state?.settings.showCasheaInSidebar !== false;

  if (!state) return null;

  return (
    <div className="min-h-dvh bg-bg">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:inline-flex focus:min-h-11 focus:items-center"
      >
        Saltar al contenido
      </a>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        casheaBadge={casheaBadge}
        casheaBadgeTone={casheaBadgeTone}
      />
      <div
        className={cn(
          'transition-[padding] duration-200',
          sidebarCollapsed ? 'lg:pl-[78px]' : 'lg:pl-64',
        )}
      >
        <Topbar
          onNewTransaction={() => openTransaction()}
          onOpenVoice={openVoiceDictation}
          onOpenCalculator={openCalculator}
          onToggleGuide={toggleCurrentGuide}
          guideActive={Boolean(activeTour)}
        />
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1360px] px-4 pt-2.5 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none sm:px-6 lg:px-8 lg:pt-3 lg:pb-10"
        >
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center">
                <span className="h-6 w-6 animate-spinner rounded-full border-2 border-border border-t-primary" />
              </div>
            }
          >
            <Outlet
              context={
                {
                  openTransaction,
                  openVoiceDictation,
                  openCalculator,
                  openWelcomeTour,
                  resetSectionGuides,
                } satisfies ShellContext
              }
            />
          </Suspense>
        </main>
      </div>

      <MobileNav
        onNewTransaction={() => openTransaction()}
        onMore={() => setMoreOpen(true)}
        moreOpen={moreOpen}
        casheaBadge={showCasheaInSidebar ? casheaBadge : 0}
        casheaBadgeTone={casheaBadgeTone}
      />
      <MoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        onOpenVoice={openVoiceDictation}
        onOpenCalculator={openCalculator}
        showCashea={showCasheaInSidebar}
        casheaBadge={casheaBadge}
        casheaBadgeTone={casheaBadgeTone}
      />
      <SpotlightTour
        key={activeTour?.key ?? 0}
        open={Boolean(activeTour)}
        steps={activeTour?.steps ?? []}
        onClose={closeTour}
      />
      <VoiceTransactionModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onEditDraft={(draft) => openTransaction(undefined, draft)}
      />
      <TransactionModal
        open={txOpen}
        onClose={closeTransaction}
        transaction={txEditing}
        draft={txDraft}
      />
      <ConversionCalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />
    </div>
  );
}

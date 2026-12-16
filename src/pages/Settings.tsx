import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Field, Toggle } from '../components/ui/Controls';
import { ConfirmDialog } from '../components/ui/Feedback';
import { EXTRA_CURRENCIES } from '../lib/constants';
import { normalizeAppData } from '../lib/seed';
import { cn, downloadFile, initials, parseAmount, roundTo } from '../lib/utils';
import { APP_CHANNEL_LABEL, APP_VERSION, IS_BETA } from '../lib/version';
import { useApp } from '../store/AppProvider';
import type { Currency, ThemeMode } from '../types';

/* ------------------------------- Fila de moneda ------------------------------- */

function CurrencyRow({ currency }: { currency: Currency }) {
  const { state, updateCurrency, removeCurrency, toast } = useApp();
  const base = state!.settings.baseCurrency;
  const isBase = currency.code === base;
  const isUsd = currency.code === 'USD';
  const [rateStr, setRateStr] = useState(() => String(roundTo(currency.usdRate, 6)));

  useEffect(() => {
    setRateStr(String(roundTo(currency.usdRate, 6)));
  }, [currency.usdRate]);

  const commitRate = () => {
    const value = parseAmount(rateStr);
    if (!(value > 0)) {
      setRateStr(String(roundTo(currency.usdRate, 6)));
      if (rateStr.trim() !== '') toast('La tasa debe ser mayor que cero.', 'error');
      return;
    }
    if (Math.abs(value - currency.usdRate) < 1e-9) return;
    const ok = updateCurrency(currency.code, { usdRate: roundTo(value, 6) });
    if (ok) {
      toast(`Tasa de ${currency.code} actualizada.`, 'success');
    } else {
      setRateStr(String(roundTo(currency.usdRate, 6)));
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-2xl border border-border bg-surface-2 px-3.5 py-3 sm:flex-row sm:items-center',
        !currency.enabled && 'opacity-70',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-[12px] font-extrabold text-text shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
          {currency.symbol.length > 4 ? currency.code.slice(0, 3) : currency.symbol}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-extrabold text-text">{currency.code}</span>
            {isBase && (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-primary">
                Moneda base
              </span>
            )}
            {currency.code === 'USD' && !isBase && (
              <span className="rounded-full bg-info-soft px-2 py-0.5 text-[10px] font-extrabold text-info">
                Referencia
              </span>
            )}
          </div>
          <div className="mt-0.5 truncate text-[11.5px] font-semibold text-muted">
            {currency.name}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
        {currency.enabled ? (
          isUsd ? (
            <span className="text-[11.5px] font-semibold text-faint">Tasa fija: 1 USD = 1 USD</span>
          ) : (
            <label className="flex items-center gap-2 text-[11.5px] font-bold text-muted">
              <span className="whitespace-nowrap">1 USD =</span>
              <input
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                onBlur={commitRate}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                inputMode="decimal"
                aria-label={`Tasa de cambio de ${currency.code}`}
                className="h-9 w-[108px] rounded-xl border border-border bg-surface px-2.5 text-right text-[12.5px] font-extrabold text-text outline-none transition-colors focus:border-primary focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_16%,transparent)]"
              />
              <span className="w-10 font-extrabold text-text">{currency.code}</span>
            </label>
          )
        ) : (
          <span className="text-[11.5px] font-semibold text-faint">Moneda inactiva</span>
        )}

        <div className="flex items-center gap-2.5">
          <Toggle
            checked={currency.enabled}
            disabled={isBase}
            onChange={(checked) => {
              const ok = updateCurrency(currency.code, { enabled: checked });
              if (ok) {
                toast(
                  checked
                    ? `${currency.code} activada. Ya puedes usarla en cuentas.`
                    : `${currency.code} desactivada.`,
                  'info',
                );
              }
            }}
            label={currency.enabled ? `Desactivar ${currency.code}` : `Activar ${currency.code}`}
            hideText
          />
          {!isBase && (
            <button
              type="button"
              aria-label={`Eliminar ${currency.code}`}
              title="Eliminar moneda"
              onClick={() => {
                const ok = removeCurrency(currency.code);
                if (ok) toast(`Moneda ${currency.code} eliminada.`, 'info');
              }}
              className="focus-ring flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-faint transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Página ------------------------------- */

export default function Settings() {
  const {
    state,
    theme,
    setTheme,
    cloudEnabled,
    user,
    syncStatus,
    syncError,
    lastSyncedAt,
    syncNow,
    signOut,
    updateProfile,
    updateSettings,
    refreshRates,
    addCurrency,
    importState,
    loadDemo,
    resetAll,
    toast,
  } = useApp();

  const state0 = state!;
  const [name, setName] = useState(state0.profile.name);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddCurrency, setShowAddCurrency] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newRate, setNewRate] = useState('');
  const [newSuffix, setNewSuffix] = useState(false);
  const [currencyError, setCurrencyError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ data: unknown; fileName: string } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(state0.profile.name);
  }, [state0.profile.name]);

  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;
  const enabledCurrencies = currencies.filter((c) => c.enabled);

  const handleSaveProfile = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('Escribe un nombre.', 'error');
      return;
    }
    if (trimmed === state0.profile.name) return;
    updateProfile({ name: trimmed });
    toast('Perfil actualizado.', 'success');
  };

  const handleRefreshRates = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshRates();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddCurrency = () => {
    setCurrencyError(null);
    const code = newCode.trim().toUpperCase();
    const rate = parseAmount(newRate);
    if (!code) {
      setCurrencyError('Escribe el código de la moneda (ej. COP, BRL, BTC).');
      return;
    }
    if (!(rate > 0)) {
      setCurrencyError(
        'La tasa debe ser mayor que cero. Indica cuántas unidades equivalen a 1 USD.',
      );
      return;
    }
    const ok = addCurrency({
      code,
      name: newName.trim() || code,
      symbol: newSymbol.trim() || code,
      usdRate: rate,
      suffix: newSuffix,
      decimals: 2,
    });
    if (ok) {
      setNewCode('');
      setNewName('');
      setNewSymbol('');
      setNewRate('');
      setNewSuffix(false);
      setShowAddCurrency(false);
    }
  };

  const handleCodeBlur = () => {
    const code = newCode.trim().toUpperCase();
    const known = EXTRA_CURRENCIES.find((c) => c.code === code);
    if (known) {
      if (!newName.trim()) setNewName(known.name);
      if (!newSymbol.trim()) setNewSymbol(known.symbol);
    }
  };

  const handleExport = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(
      `marea-respaldo-${date}.json`,
      JSON.stringify(state0, null, 2),
      'application/json',
    );
    toast('Respaldo exportado.', 'success');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!normalizeAppData(parsed)) {
        toast('El archivo no parece un respaldo válido de Marea.', 'error');
        return;
      }
      setPendingImport({ data: parsed, fileName: file.name });
    } catch {
      toast('No se pudo leer el archivo. Asegúrate de que sea un JSON válido.', 'error');
    }
  };

  const lastRatesLabel = state0.settings.lastRatesUpdate
    ? new Date(state0.settings.lastRatesUpdate).toLocaleString('es-VE', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Aún no se han actualizado en este dispositivo';

  const themes: { value: ThemeMode; label: string; icon: typeof Sun; desc: string }[] = [
    { value: 'light', label: 'Claro', icon: Sun, desc: 'Luminoso y cálido' },
    { value: 'dark', label: 'Oscuro', icon: Moon, desc: 'Cómodo de noche' },
    { value: 'system', label: 'Sistema', icon: Monitor, desc: 'Sigue tu dispositivo' },
  ];

  const cloudStatusLabel =
    syncStatus === 'syncing'
      ? 'Sincronizando…'
      : syncStatus === 'synced'
        ? 'Todo sincronizado'
        : syncStatus === 'error'
          ? 'Error de sincronización'
          : 'Conectado';

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-5">
      {/* Perfil */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <UserRound className="h-4.5 w-4.5" />
          </span>
          <div>
            <h3 className="text-[15px] leading-tight font-extrabold text-text">Perfil</h3>
            <p className="text-[12px] font-medium text-muted">
              Cómo te saludamos y te identificamos.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-sm font-extrabold text-white">
              {initials(state0.profile.name || 'Marea')}
            </div>
          </div>
          <Field label="Nombre" className="flex-1">
            <input
              className="field h-11"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Tu nombre"
            />
          </Field>
          <Button
            className="h-11"
            onClick={handleSaveProfile}
            disabled={!name.trim() || name.trim() === state0.profile.name}
          >
            Guardar
          </Button>
        </div>
        {user?.email && (
          <p className="mt-3 text-[12px] font-semibold text-muted">
            Cuenta: <span className="font-bold text-text">{user.email}</span>
          </p>
        )}
      </section>

      {/* Apariencia */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-[15px] leading-tight font-extrabold text-text">Apariencia</h3>
          <p className="mt-0.5 text-[12px] font-medium text-muted">
            Elige cómo se ve Marea en tu dispositivo.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2.5 sm:max-w-md">
          {themes.map((t) => {
            const active = theme === t.value;
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setTheme(t.value)}
                aria-pressed={active}
                className={cn(
                  'focus-ring flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border px-3 py-3.5 transition-all sm:items-start sm:text-left',
                  active
                    ? 'border-primary bg-primary-soft shadow-[0_0_0_1px_var(--primary)]'
                    : 'border-border bg-surface-2 hover:bg-surface-3',
                )}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl',
                    active ? 'bg-primary text-primary-fg' : 'bg-surface text-muted',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-[13px] font-extrabold text-text">{t.label}</span>
                <span className="hidden text-[10.5px] font-semibold text-muted sm:block">
                  {t.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Monedas y tasas */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[15px] leading-tight font-extrabold text-text">
              Monedas y tasas de cambio
            </h3>
            <p className="mt-0.5 text-[12px] font-medium text-muted">
              Las tasas se guardan contra el dólar: 1 USD = X moneda.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleRefreshRates} disabled={refreshing}>
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
            Actualizar tasas (BCV)
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Moneda base"
            hint="Solo cambia cómo se muestran tus totales y reportes. No convierte ni modifica tus cuentas."
          >
            <select
              className="field h-11"
              aria-label="Moneda base"
              value={base}
              onChange={(e) => {
                const next = e.target.value;
                updateSettings({ baseCurrency: next });
                toast(`Moneda base cambiada a ${next}.`, 'success');
              }}
            >
              {enabledCurrencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3">
            <Toggle
              checked={state0.settings.autoUpdateRates}
              onChange={(checked) => {
                updateSettings({ autoUpdateRates: checked });
                toast(
                  checked
                    ? 'Las tasas se actualizarán automáticamente.'
                    : 'Actualización automática desactivada.',
                  'info',
                );
              }}
              label="Actualizar tasas automáticamente"
              description="Trae la tasa oficial BCV del dólar y del euro al abrir la app (máx. cada 12 h)."
            />
          </div>
        </div>

        <p className="mt-3 text-[11.5px] font-medium text-faint">
          Última actualización: {lastRatesLabel} · Fuente: ve.dolarapi.com (tasa oficial). También
          puedes editar cualquier tasa manualmente; se usa para convertir entre monedas.
        </p>

        <div className="mt-4 space-y-2">
          {currencies.map((c) => (
            <CurrencyRow key={c.code} currency={c} />
          ))}
        </div>

        {showAddCurrency ? (
          <div className="mt-3 animate-fade-in space-y-3 rounded-2xl border border-border bg-surface-2 p-4">
            <div className="text-[13px] font-extrabold text-text">Agregar moneda personalizada</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Código">
                <input
                  className="field h-10 uppercase"
                  placeholder="COP"
                  value={newCode}
                  maxLength={8}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  onBlur={handleCodeBlur}
                />
              </Field>
              <Field label="Nombre">
                <input
                  className="field h-10"
                  placeholder="Peso colombiano"
                  value={newName}
                  maxLength={30}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </Field>
              <Field label="Símbolo">
                <input
                  className="field h-10"
                  placeholder="$ / COP$"
                  value={newSymbol}
                  maxLength={8}
                  onChange={(e) => setNewSymbol(e.target.value)}
                />
              </Field>
              <Field label="1 USD =">
                <input
                  className="field h-10"
                  placeholder="4000"
                  inputMode="decimal"
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                />
              </Field>
            </div>
            <Toggle
              checked={newSuffix}
              onChange={setNewSuffix}
              label="Mostrar el símbolo después del monto"
              description="Útil para cripto: 12,50 USDT en lugar de USDT 12,50."
            />
            {currencyError && (
              <div className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[12.5px] font-bold text-danger">
                {currencyError}
              </div>
            )}
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowAddCurrency(false);
                  setCurrencyError(null);
                }}
              >
                Cancelar
              </Button>
              <Button size="sm" onClick={handleAddCurrency}>
                Agregar moneda
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowAddCurrency(true)}
            className="focus-ring mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-1.5 text-[12.5px] font-extrabold text-primary transition-colors hover:bg-primary-soft"
          >
            <Plus className="h-4 w-4" />
            Agregar otra moneda
          </button>
        )}
      </section>

      {/* Nube / Supabase */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-info-soft text-info">
            {cloudEnabled ? (
              <Cloud className="h-4.5 w-4.5" />
            ) : (
              <CloudOff className="h-4.5 w-4.5" />
            )}
          </span>
          <div>
            <h3 className="text-[15px] leading-tight font-extrabold text-text">
              Sincronización en la nube
            </h3>
            <p className="text-[12px] font-medium text-muted">
              Supabase · un documento privado por usuario.
            </p>
          </div>
        </div>

        {cloudEnabled ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[13px] font-extrabold text-text">{cloudStatusLabel}</div>
                <div className="mt-0.5 text-[12px] font-semibold text-muted">
                  {user?.email ?? 'Sin sesión'}
                  {lastSyncedAt
                    ? ` · última sincronización ${new Date(lastSyncedAt).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}`
                    : ''}
                </div>
                {syncError && (
                  <div className="mt-1.5 text-[12px] font-semibold text-danger">{syncError}</div>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => void syncNow()}>
                  <RefreshCw
                    className={cn('h-3.5 w-3.5', syncStatus === 'syncing' && 'animate-spin')}
                  />
                  Sincronizar ahora
                </Button>
                <Button variant="danger-soft" size="sm" onClick={() => void signOut()}>
                  <LogOut className="h-3.5 w-3.5" />
                  Salir
                </Button>
              </div>
            </div>
            <p className="text-[11.5px] leading-relaxed font-medium text-faint">
              Cada cambio se guarda automáticamente en tu navegador y se envía a Supabase unos
              instantes después. Si dos dispositivos editan a la vez, gana el último cambio hecho.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3.5 text-[12.5px] leading-relaxed font-medium text-muted">
              <span className="font-extrabold text-text">Estás en modo local.</span> Tus datos se
              guardan solo en este navegador con localStorage. Si borras los datos del navegador o
              cambias de dispositivo, no los tendrás: exporta un respaldo periódicamente.
            </div>
            <div className="rounded-2xl border border-dashed border-border px-4 py-3.5">
              <div className="text-[12.5px] font-extrabold text-text">¿Cómo activar la nube?</div>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[12px] leading-relaxed font-medium text-muted">
                <li>Crea un proyecto gratuito en supabase.com.</li>
                <li>
                  En el SQL Editor, ejecuta el archivo{' '}
                  <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text">
                    supabase/schema.sql
                  </code>{' '}
                  del proyecto.
                </li>
                <li>
                  Copia tu URL y tu anon key (Project Settings → API) en el archivo{' '}
                  <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text">
                    .env
                  </code>{' '}
                  como <code className="font-mono text-[11px] text-text">VITE_SUPABASE_URL</code> y{' '}
                  <code className="font-mono text-[11px] text-text">VITE_SUPABASE_ANON_KEY</code>.
                </li>
                <li>
                  Reinicia la app, crea tu cuenta y, si quieres, importa aquí tu respaldo JSON.
                </li>
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* Datos */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-[15px] leading-tight font-extrabold text-text">Tus datos</h3>
          <p className="mt-0.5 text-[12px] font-medium text-muted">
            Exporta, importa o reinicia Marea. El respaldo incluye cuentas, movimientos,
            presupuestos, metas y deudas.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExport}
            className="focus-ring flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
              <Download className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-text">Exportar respaldo</span>
              <span className="text-[11.5px] font-semibold text-muted">
                Descarga un archivo JSON
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="focus-ring flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-info">
              <Upload className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-text">Importar respaldo</span>
              <span className="text-[11.5px] font-semibold text-muted">
                Reemplaza los datos actuales
              </span>
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            type="button"
            onClick={() => setConfirmDemo(true)}
            className="focus-ring flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3 text-left transition-colors hover:bg-surface-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-amber">
              <RefreshCw className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-text">
                Cargar datos de ejemplo
              </span>
              <span className="text-[11.5px] font-semibold text-muted">
                Reemplaza todo por una demo
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="focus-ring flex cursor-pointer items-center gap-3 rounded-2xl border border-danger/20 bg-danger-soft/60 px-4 py-3 text-left transition-colors hover:bg-danger-soft"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-danger">
              <Trash2 className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[13px] font-extrabold text-danger">
                Borrar todos mis datos
              </span>
              <span className="text-[11.5px] font-semibold text-danger/75">
                Reinicia Marea desde cero
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Acerca de */}
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="Marea" className="h-11 w-11 rounded-xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-extrabold text-text">
                Marea · Finanzas personales
              </span>
              <span
                className={
                  IS_BETA
                    ? 'rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-primary'
                    : 'rounded-full bg-info-soft px-2 py-0.5 text-[10px] font-extrabold text-info'
                }
              >
                {APP_CHANNEL_LABEL}
              </span>
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-muted">
              Versión {APP_VERSION} · PWA instalable · Hecha para Venezuela
            </div>
          </div>
        </div>
        <p className="max-w-sm text-[11.5px] leading-relaxed font-medium text-faint">
          Instálala desde el menú de tu navegador (“Instalar app” o “Añadir a pantalla de inicio”)
          para usarla como una app. Tus cuentas son tuyas: nada se comparte con terceros.
        </p>
      </section>

      {/* Diálogos */}
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          void resetAll();
        }}
        title="¿Borrar todos tus datos?"
        message={
          cloudEnabled
            ? 'Se eliminarán tus cuentas, movimientos, presupuestos, metas y deudas de este dispositivo y de la nube. Volverás a la pantalla de inicio y no se puede deshacer.'
            : 'Se eliminarán tus cuentas, movimientos, presupuestos, metas y deudas de este dispositivo. Volverás a la pantalla de inicio y no se puede deshacer.'
        }
        confirmLabel="Sí, borrar todo"
      />

      <ConfirmDialog
        open={confirmDemo}
        onClose={() => setConfirmDemo(false)}
        onConfirm={() => loadDemo()}
        title="Cargar datos de ejemplo"
        message="Se reemplazarán todos tus datos actuales por los de la cuenta de demostración (cuentas, movimientos, presupuestos, metas y deudas ficticias). Te recomendamos exportar un respaldo antes."
        confirmLabel="Sí, cargar demo"
        tone="primary"
      />

      <ConfirmDialog
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            importState(pendingImport.data);
          }
          setPendingImport(null);
        }}
        title="Importar respaldo"
        message={`Se reemplazarán todos tus datos actuales por los del archivo "${pendingImport?.fileName ?? ''}". Esta acción no se puede deshacer.`}
        confirmLabel="Sí, importar"
        cancelLabel="Cancelar"
        tone="primary"
      />
    </div>
  );
}

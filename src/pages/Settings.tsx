import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
  WalletCards,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CurrencyFlag } from '../components/CurrencyFlag';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { Field, Toggle } from '../components/ui/Controls';
import { ConfirmDialog } from '../components/ui/Feedback';
import { Select } from '../components/ui/Select';
import { EXTRA_CURRENCIES } from '../lib/constants';
import { normalizeAppData } from '../lib/seed';
import {
  cn,
  convert,
  downloadFile,
  formatMoney,
  initials,
  parseAmount,
  roundTo,
} from '../lib/utils';
import { APP_CHANNEL_LABEL, APP_VERSION } from '../lib/version';
import { useApp } from '../store/AppProvider';
import type { Currency, PaymentProfile, ThemeMode } from '../types';

/* ------------------------------- Fila de moneda ------------------------------- */

function CurrencyRow({ currency }: { currency: Currency }) {
  const { state, updateCurrency, removeCurrency, toast } = useApp();
  const base = state!.settings.baseCurrency;
  const isBase = currency.code === base;
  const isUsd = currency.code === 'USD';
  const currencies = state!.settings.currencies;
  const ves = currencies.find((c) => c.code === 'VES' && c.enabled);
  const vesValue =
    ves && !isUsd && currency.code !== 'VES' ? convert(1, currency.code, 'VES', currencies) : null;
  const [confirmRemove, setConfirmRemove] = useState(false);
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
    <li className="grid grid-cols-[1fr_auto] items-center gap-3 py-4 @2xl:grid-cols-[1fr_auto_6rem] @2xl:gap-5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold',
            currency.enabled ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted',
          )}
        >
          {currency.symbol.length > 4 ? currency.code.slice(0, 3) : currency.symbol}
        </span>
        <div className="min-w-0 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-extrabold text-text">{currency.code}</span>
            {(isBase || isUsd) && (
              <span className="rounded-lg bg-primary-soft px-2 py-1 text-xs font-bold text-primary">
                {isBase ? 'Moneda base' : 'Referencia'}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs font-semibold text-muted">{currency.name}</div>
        </div>
      </div>

      <div className="col-span-2 row-start-2 text-xs font-semibold text-muted @2xl:col-span-1 @2xl:row-start-auto @2xl:text-right">
        {currency.enabled ? (
          isUsd ? (
            <span>Tasa fija de 1 USD</span>
          ) : (
            <div>
              <label className="flex items-center gap-2 font-bold">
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
                  className="field h-11 min-w-0 flex-1 px-2 text-right tabular-nums @2xl:w-36 @2xl:flex-none"
                />
                <span className="min-w-0 wrap-anywhere text-left text-text @2xl:w-16">
                  {currency.code}
                </span>
              </label>
              {vesValue !== null && (
                <div className="mt-1 text-[11px] font-semibold text-faint">
                  1 {currency.code} ≈ {formatMoney(vesValue, 'VES', currencies)}
                </div>
              )}
            </div>
          )
        ) : (
          <span>Moneda inactiva</span>
        )}
      </div>
      <div className="flex items-center gap-2">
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
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Eliminar ${currency.code}`}
            title="Eliminar moneda"
            onClick={() => setConfirmRemove(true)}
            className="hover:bg-danger-soft! hover:text-danger!"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title={`¿Eliminar ${currency.code}?`}
        message="Se eliminarán la moneda y su tasa de cambio. También puedes desactivarla para conservar su configuración."
        confirmLabel="Eliminar moneda"
        onConfirm={() => {
          if (removeCurrency(currency.code)) toast(`Moneda ${currency.code} eliminada.`, 'info');
        }}
      />
    </li>
  );
}

/* ------------------------------- Página ------------------------------- */

export default function Settings() {
  const {
    state,
    theme,
    setTheme,
    setHideBalances,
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
    savePaymentProfile,
    deletePaymentProfile,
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
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payLabel, setPayLabel] = useState('');
  const [payBank, setPayBank] = useState('');
  const [payDoc, setPayDoc] = useState('');
  const [payPhone, setPayPhone] = useState('');
  const [payAccount, setPayAccount] = useState('');
  const [payNote, setPayNote] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(state0.profile.name);
  }, [state0.profile.name]);

  const base = state0.settings.baseCurrency;
  const currencies = state0.settings.currencies;
  const enabledCurrencies = currencies.filter((c) => c.enabled);
  const paymentProfiles = state0.settings.paymentProfiles ?? [];

  const openPaymentForm = (profile?: PaymentProfile) => {
    setEditingPaymentId(profile?.id ?? null);
    setPayLabel(profile?.label ?? '');
    setPayBank(profile?.bank ?? '');
    setPayDoc(profile?.documentId ?? '');
    setPayPhone(profile?.phone ?? '');
    setPayAccount(profile?.accountNumber ?? '');
    setPayNote(profile?.extraNote ?? '');
    setShowPaymentForm(true);
  };

  const handleSavePaymentProfile = () => {
    if (!payLabel.trim()) {
      toast('Escribe un nombre para este método de pago (ej. Pago Móvil Banesco).', 'error');
      return;
    }
    savePaymentProfile(
      {
        label: payLabel,
        bank: payBank,
        documentId: payDoc,
        phone: payPhone,
        accountNumber: payAccount,
        extraNote: payNote,
      },
      editingPaymentId ?? undefined,
    );
    toast(editingPaymentId ? 'Datos de pago actualizados.' : 'Datos de pago guardados.', 'success');
    setShowPaymentForm(false);
    setEditingPaymentId(null);
  };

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
    { value: 'light', label: 'Claro', icon: Sun, desc: 'Fondo claro' },
    { value: 'dark', label: 'Oscuro', icon: Moon, desc: 'Fondo oscuro' },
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
    <div className="animate-fade-up mx-auto max-w-5xl space-y-5 wrap-anywhere">
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card flex min-w-0 flex-col gap-5 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft font-extrabold text-primary">
              {initials(state0.profile.name || 'Marea')}
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight text-text">Perfil</h2>
              <p className="mt-1 text-sm text-muted">
                {user?.email ?? 'Perfil de este dispositivo'}
              </p>
            </div>
          </div>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProfile();
            }}
          >
            <Field label="Nombre" className="min-w-32 flex-1">
              <input
                className="field h-11"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="Tu nombre"
                autoComplete="given-name"
                name="name"
              />
            </Field>
            <Button
              type="submit"
              className="h-11"
              disabled={!name.trim() || name.trim() === state0.profile.name}
            >
              Guardar
            </Button>
          </form>
          <div className="mt-auto space-y-3 border-t border-border pt-4">
            <Toggle
              checked={state0.settings.hideBalances}
              onChange={setHideBalances}
              label="Ocultar montos"
              description="Oculta las cifras en los resúmenes y las listas. Los formularios siguen mostrando los importes."
            />
            <Toggle
              checked={state0.settings.showCalculatorOnHome !== false}
              onChange={(checked) => updateSettings({ showCalculatorOnHome: checked })}
              label="Mostrar calculadora en Inicio"
              description="Permite calcular conversiones y compartir tus datos de pago desde la vista principal."
            />
            <Toggle
              checked={state0.settings.showCasheaInSidebar !== false}
              onChange={(checked) => updateSettings({ showCasheaInSidebar: checked })}
              label="Mostrar Cashea en la barra lateral"
              description="Controla si el acceso directo de Cashea aparece en el menú lateral."
            />
          </div>
        </section>
        <section className="card flex min-w-0 flex-col gap-5 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-text">Apariencia</h2>
            <p className="mt-1 text-sm text-muted">Elige el tema para este dispositivo.</p>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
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
                    'focus-ring flex min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border px-1 py-4 transition-colors',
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
                  <span className="hidden text-xs font-medium text-muted xl:block">{t.desc}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Monedas y tasas */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-text">
              Monedas y tasas de cambio
            </h2>
            <p className="mt-0.5 text-sm font-medium text-muted">
              Cada tasa indica cuánto vale 1 USD en la otra moneda.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleRefreshRates} disabled={refreshing}>
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
            Actualizar tasas
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Moneda base"
            hint="Solo cambia cómo se muestran tus totales y reportes. No convierte ni modifica tus cuentas."
          >
            <Select
              aria-label="Moneda base"
              value={base}
              onChange={(next) => {
                updateSettings({ baseCurrency: next });
                toast(`Moneda base cambiada a ${next}.`, 'success');
              }}
              options={enabledCurrencies.map((c) => ({
                value: c.code,
                label: `${c.code} · ${c.name}`,
                icon: <CurrencyFlag code={c.code} className="size-4" />,
              }))}
            />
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
              description="Trae USD y EUR oficiales (BCV) y el paralelo/USDT desde ve.dolarapi.com al abrir la app (cada 4 h)."
            />
          </div>
        </div>

        <p className="mt-3 text-[11.5px] font-medium text-faint">
          Última actualización: {lastRatesLabel} · Fuente: ve.dolarapi.com (oficial BCV y
          paralelo/USDT). También puedes editar cualquier tasa manualmente; se usa para convertir
          entre monedas.
        </p>

        <ul className="@container mt-4 divide-y divide-border border-y border-border">
          {currencies.map((c) => (
            <CurrencyRow key={c.code} currency={c} />
          ))}
        </ul>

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
              <div
                role="alert"
                className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[12.5px] font-bold text-danger"
              >
                {currencyError}
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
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

      {/* Datos de pago para compartir */}
      <section id="datos-pago" className="card scroll-mt-28 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <WalletCards className="size-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-text">
                Datos de pago para compartir
              </h2>
              <p className="mt-0.5 text-sm font-medium text-muted">
                Guarda tu Pago Móvil, cuentas o billeteras para enviarlos junto al monto desde la
                calculadora de Inicio.
              </p>
            </div>
          </div>
          {!showPaymentForm && (
            <Button size="sm" variant="secondary" onClick={() => openPaymentForm()}>
              <Plus className="size-4" aria-hidden="true" />
              Agregar método
            </Button>
          )}
        </div>

        {showPaymentForm && (
          <div className="mb-4 space-y-3 rounded-2xl border border-border bg-surface-2 p-4">
            <div className="text-[13px] font-extrabold text-text">
              {editingPaymentId ? 'Editar datos de pago' : 'Nuevo método de pago'}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nombre visible">
                <input
                  className="field h-10"
                  placeholder="Ej. Pago Móvil Banesco"
                  value={payLabel}
                  onChange={(e) => setPayLabel(e.target.value)}
                  maxLength={50}
                />
              </Field>
              <Field label="Banco o plataforma (opcional)">
                <input
                  className="field h-10"
                  placeholder="Ej. Banesco, Zelle, Binance Pay"
                  value={payBank}
                  onChange={(e) => setPayBank(e.target.value)}
                  maxLength={50}
                />
              </Field>
              <Field label="Cédula o RIF (opcional)">
                <input
                  className="field h-10"
                  placeholder="Ej. V-12345678"
                  value={payDoc}
                  onChange={(e) => setPayDoc(e.target.value)}
                  maxLength={30}
                />
              </Field>
              <Field label="Teléfono (opcional)">
                <input
                  className="field h-10"
                  placeholder="Ej. 0414-0000000"
                  value={payPhone}
                  onChange={(e) => setPayPhone(e.target.value)}
                  maxLength={30}
                />
              </Field>
              <Field label="Cuenta, correo o ID (opcional)">
                <input
                  className="field h-10"
                  placeholder="Ej. 0134-… / correo@ejemplo.com"
                  value={payAccount}
                  onChange={(e) => setPayAccount(e.target.value)}
                  maxLength={80}
                />
              </Field>
              <Field label="Nota adicional (opcional)">
                <input
                  className="field h-10"
                  placeholder="Ej. Enviar captura al WhatsApp"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  maxLength={80}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowPaymentForm(false);
                  setEditingPaymentId(null);
                }}
              >
                Cancelar
              </Button>
              <Button size="sm" onClick={handleSavePaymentProfile}>
                {editingPaymentId ? 'Guardar cambios' : 'Guardar método'}
              </Button>
            </div>
          </div>
        )}

        {paymentProfiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface-2/60 px-4 py-5 text-center text-xs font-semibold text-muted">
            Aún no has guardado datos de pago. Agrega tu Pago Móvil o cuenta para copiarlo y
            compartirlo directo desde Inicio.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {paymentProfiles.map((p) => (
              <div
                key={p.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="truncate text-sm font-extrabold text-text">{p.label}</div>
                  {p.bank && <div className="text-xs font-semibold text-muted">{p.bank}</div>}
                  {p.documentId && (
                    <div className="text-xs font-medium text-muted">C.I./RIF: {p.documentId}</div>
                  )}
                  {p.phone && <div className="text-xs font-medium text-muted">Tel: {p.phone}</div>}
                  {p.accountNumber && (
                    <div className="truncate text-xs font-medium text-muted">{p.accountNumber}</div>
                  )}
                  {p.extraNote && (
                    <div className="text-[11px] font-medium text-faint">{p.extraNote}</div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${p.label}`}
                    onClick={() => openPaymentForm(p)}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="danger-soft"
                    size="icon-sm"
                    aria-label={`Eliminar ${p.label}`}
                    onClick={() => {
                      deletePaymentProfile(p.id);
                      toast('Método de pago eliminado.', 'info');
                    }}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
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
            <h2 className="text-lg font-extrabold tracking-tight text-text">
              {cloudEnabled ? 'Sincronización en la nube' : 'Modo local'}
            </h2>
            <p className="text-sm font-medium text-muted">
              {cloudEnabled
                ? 'Consulta cuándo se guardó tu último cambio.'
                : 'Tus datos se guardan solo en este navegador.'}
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
              <div className="flex flex-wrap gap-2">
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
          <p className="text-sm leading-relaxed text-muted">
            Exporta un respaldo antes de cambiar de dispositivo o borrar los datos de tu navegador.
          </p>
        )}
      </section>

      {/* Datos */}
      <section className="card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-extrabold tracking-tight text-text">Tus datos</h2>
          <p className="mt-0.5 text-sm font-medium text-muted">
            Exporta, importa o reinicia Marea. El respaldo incluye cuentas, movimientos,
            presupuestos, metas, deudas, listas y Cashea.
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
              <span className="text-[11.5px] font-semibold text-danger">
                Reinicia Marea desde cero
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Acerca de */}
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <Logo compact imgClassName="size-11" />
          <div>
            <h2 className="font-extrabold tracking-tight">Marea · {APP_CHANNEL_LABEL}</h2>
            <p className="mt-1 text-xs font-semibold text-muted">
              Versión {APP_VERSION} · Hecha para Venezuela
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/guide"
            className="focus-ring inline-flex h-9 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-xs font-bold text-text transition-colors hover:border-border-strong"
          >
            Manual y guía
          </Link>
          <Link
            to="/changelog"
            className="focus-ring inline-flex h-9 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-xs font-bold text-text transition-colors hover:border-border-strong"
          >
            Ver novedades
          </Link>
          <Link
            to="/support"
            className="focus-ring inline-flex h-9 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-xs font-bold text-text transition-colors hover:border-border-strong"
          >
            Centro de soporte
          </Link>
        </div>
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

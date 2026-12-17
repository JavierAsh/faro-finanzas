import {
  Cake,
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Share2,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  WalletCards,
} from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CurrencyFlag } from '../components/CurrencyFlag';
import { Logo } from '../components/Logo';
import { Button } from '../components/ui/Button';
import { Field, Toggle } from '../components/ui/Controls';
import { DatePicker } from '../components/ui/DatePicker';
import { ConfirmDialog } from '../components/ui/Feedback';
import { Select } from '../components/ui/Select';
import { EXTRA_CURRENCIES, HOME_CARD_DEFAULT } from '../lib/constants';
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
import type { Currency, HomeCardId, PaymentProfile, ThemeMode } from '../types';

/* ------------------------------- Fila de moneda ------------------------------- */

function CurrencyRow({ currency }: { currency: Currency }) {
  const { state, updateCurrency, removeCurrency, toast } = useApp();
  const base = state!.settings.baseCurrency;
  const isBase = currency.code === base;
  const isUsd = currency.code === 'USD';
  const isUsdt = currency.code === 'USDT';
  const currencies = state!.settings.currencies;
  const ves = currencies.find((c) => c.code === 'VES' && c.enabled);
  const vesValue =
    ves && !isUsd && currency.code !== 'VES' ? convert(1, currency.code, 'VES', currencies) : null;
  const [confirmRemove, setConfirmRemove] = useState(false);

  // Para USDT la tasa editable en ajustes es su valor en bolívares (vesRate), manteniendo $1 = 1 USDT.
  const currentEditableRate = isUsdt
    ? (currency.vesRate ?? (ves ? roundTo(ves.usdRate, 2) : 1061.31))
    : currency.usdRate;
  const [rateStr, setRateStr] = useState(() => String(roundTo(currentEditableRate, 6)));

  useEffect(() => {
    setRateStr(String(roundTo(currentEditableRate, 6)));
  }, [currentEditableRate]);

  const commitRate = () => {
    const value = parseAmount(rateStr);
    if (!(value > 0)) {
      setRateStr(String(roundTo(currentEditableRate, 6)));
      if (rateStr.trim() !== '') toast('La tasa debe ser mayor que cero.', 'error');
      return;
    }
    if (Math.abs(value - currentEditableRate) < 1e-9) return;
    const ok = isUsdt
      ? updateCurrency(currency.code, { usdRate: 1, vesRate: roundTo(value, 4) })
      : updateCurrency(currency.code, { usdRate: roundTo(value, 6) });
    if (ok) {
      toast(`Tasa de ${currency.code} actualizada.`, 'success');
    } else {
      setRateStr(String(roundTo(currentEditableRate, 6)));
    }
  };

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4 @2xl:grid-cols-[1fr_auto_6rem] @2xl:gap-5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold sm:size-11',
            currency.enabled ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-muted',
          )}
        >
          {currency.symbol.length > 4 ? currency.code.slice(0, 3) : currency.symbol}
        </span>
        <div className="min-w-0 wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-extrabold text-text">{currency.code}</span>
            {(isBase || isUsd) && (
              <span className="rounded-lg bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary">
                {isBase ? 'Moneda base' : 'Referencia'}
              </span>
            )}
            {isUsdt && (
              <span className="rounded-lg bg-positive-soft px-2 py-0.5 text-[11px] font-bold text-positive">
                1 USDT = $1 USD
              </span>
            )}
          </div>
          <div className="mt-1 text-xs font-semibold text-muted">{currency.name}</div>
        </div>
      </div>

      <div className="col-span-2 row-start-2 min-w-0 text-xs font-semibold text-muted @2xl:col-span-1 @2xl:row-start-auto @2xl:text-right">
        {currency.enabled ? (
          isUsd ? (
            <span>Tasa fija de 1 USD</span>
          ) : (
            <div>
              <label className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 font-bold @2xl:flex @2xl:justify-end">
                <span className="whitespace-nowrap">{isUsdt ? '1 USDT =' : '1 USD ='}</span>
                <input
                  size={1}
                  value={rateStr}
                  onChange={(e) => setRateStr(e.target.value)}
                  onBlur={commitRate}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  inputMode="decimal"
                  aria-label={`Tasa de cambio de ${currency.code}`}
                  className="field h-10 w-full min-w-0 px-2.5 text-right tabular-nums @2xl:w-36 @2xl:flex-none"
                />
                <span className="text-left text-text whitespace-nowrap @2xl:w-14">
                  {isUsdt ? 'Bs.' : currency.code}
                </span>
              </label>
              {vesValue !== null && !isUsdt && (
                <div className="mt-1 text-[11px] font-semibold text-faint">
                  1 {currency.code} ≈ {formatMoney(vesValue, 'VES', currencies)}
                </div>
              )}
              {isUsdt && (
                <div className="mt-1 text-[11px] font-semibold text-faint">
                  En cuentas internacionales vale $1 · Los bolívares usan esta tasa.
                </div>
              )}
            </div>
          )
        ) : (
          <span>Moneda inactiva</span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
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
  const { hash } = useLocation();
  const authEmail = user?.email ?? '';
  const [name, setName] = useState(state0.profile.name);
  const [email, setEmail] = useState(authEmail || (state0.profile.email ?? ''));
  const [phone, setPhone] = useState(state0.profile.phone ?? '');
  const [birthDate, setBirthDate] = useState(state0.profile.birthDate ?? '');
  const [inviteCopied, setInviteCopied] = useState<'link' | 'msg' | null>(null);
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

  useEffect(() => {
    const id = hash.replace(/^#/, '');
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);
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
    setEmail(authEmail || (state0.profile.email ?? ''));
    setPhone(state0.profile.phone ?? '');
    setBirthDate(state0.profile.birthDate ?? '');
  }, [
    state0.profile.name,
    state0.profile.email,
    state0.profile.phone,
    state0.profile.birthDate,
    authEmail,
  ]);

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

  const profileChanged =
    name.trim() !== state0.profile.name ||
    (!authEmail && email.trim() !== (state0.profile.email ?? '')) ||
    phone.trim() !== (state0.profile.phone ?? '') ||
    birthDate !== (state0.profile.birthDate ?? '');

  const handleSaveProfile = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('Escribe un nombre.', 'error');
      return;
    }
    const cleanEmail = authEmail || email.trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast('Revisa el formato del correo electrónico.', 'error');
      return;
    }
    if (!profileChanged) return;
    updateProfile({
      name: trimmed,
      email: authEmail ? state0.profile.email : cleanEmail,
      phone: phone.trim(),
      birthDate: birthDate.trim(),
    });
    toast('Perfil actualizado.', 'success');
  };

  const appInviteUrl =
    typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? window.location.origin
      : 'https://mareafinanzas.vercel.app';
  const inviteText = `Estoy usando Marea para controlar mis cuentas en bolívares, dólares y USDT, cuotas de Cashea, garantías y presupuestos desde el teléfono. Pruébala gratis aquí: ${appInviteUrl}`;

  const copyInvite = async (kind: 'link' | 'msg') => {
    try {
      await navigator.clipboard.writeText(kind === 'link' ? appInviteUrl : inviteText);
      setInviteCopied(kind);
      toast(
        kind === 'link' ? 'Enlace de Marea copiado.' : 'Mensaje de invitación copiado.',
        'success',
      );
      setTimeout(() => setInviteCopied(null), 1800);
    } catch {
      toast('No se pudo copiar al portapapeles.', 'error');
    }
  };

  const shareInvite = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Marea · Finanzas personales',
          text: 'Te invito a organizar tus finanzas en bolívares, dólares y USDT con Marea:',
          url: appInviteUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await copyInvite('msg');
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
      {/* Atajos rápidos de navegación en Ajustes */}
      <nav
        aria-label="Secciones de Ajustes"
        className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-0.5"
      >
        {[
          { href: '#perfil', label: 'Perfil' },
          { href: '#preferencias', label: 'Apariencia' },
          { href: '#tasas', label: 'Monedas y tasas' },
          { href: '#datos-pago', label: 'Datos de pago' },
          { href: '#invitar', label: 'Invitar amigos' },
          { href: '#respaldos', label: 'Respaldo y nube' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="focus-ring shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-bold text-muted transition-colors hover:border-primary/40 hover:text-primary"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="grid gap-5 lg:grid-cols-12">
        <section
          id="perfil"
          className="card flex min-w-0 scroll-mt-28 flex-col gap-5 p-4 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-3.5">
            <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-primary-soft text-base font-extrabold text-primary">
              {initials(state0.profile.name || 'Marea')}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-text">
                  Datos personales
                </h2>
                {authEmail && (
                  <span className="rounded-full bg-positive-soft px-2 py-0.5 text-[10.5px] font-extrabold text-positive">
                    Cuenta activa
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-sm font-medium text-muted">
                {authEmail || state0.profile.email || 'Perfil guardado en este dispositivo'}
              </p>
            </div>
          </div>

          <form
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProfile();
            }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nombre">
                <input
                  className="field h-11 min-w-0"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  placeholder="Tu nombre"
                  autoComplete="name"
                  name="name"
                />
              </Field>

              <Field
                label="Correo electrónico"
                hint={authEmail ? 'Vinculado a tu sesión.' : undefined}
              >
                <div className="relative flex items-center">
                  <Mail
                    className="pointer-events-none absolute left-3 size-4 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    className="field h-11 min-w-0 pl-9"
                    value={authEmail || email}
                    readOnly={Boolean(authEmail)}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    autoComplete="email"
                    aria-label="Correo electrónico"
                  />
                </div>
              </Field>

              <Field label="Teléfono">
                <div className="relative flex items-center">
                  <Phone
                    className="pointer-events-none absolute left-3 size-4 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    className="field h-11 min-w-0 pl-9"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={24}
                    placeholder="Ej. +58 414-0000000"
                    autoComplete="tel"
                    aria-label="Número de teléfono"
                  />
                </div>
              </Field>

              <Field label="Fecha de nacimiento">
                <div className="flex items-center gap-2">
                  <Cake className="size-4 shrink-0 text-muted" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <DatePicker
                      value={birthDate}
                      onChange={setBirthDate}
                      allowClear
                      placeholder="Elegir fecha"
                      aria-label="Fecha de nacimiento"
                    />
                  </div>
                </div>
              </Field>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                className="h-10 w-full sm:w-auto"
                disabled={!name.trim() || !profileChanged}
              >
                Guardar perfil
              </Button>
            </div>
          </form>
        </section>

        <section
          id="preferencias"
          className="card flex min-w-0 scroll-mt-28 flex-col justify-between gap-5 p-4 sm:p-6 lg:col-span-5"
        >
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-text">
              Apariencia y preferencias
            </h2>
            <p className="mt-1 text-sm text-muted">
              Personaliza el tema, la privacidad y accesos visibles.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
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
                      'focus-ring flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-3 transition-colors',
                      active
                        ? 'border-primary bg-primary-soft shadow-[0_0_0_1px_var(--primary)]'
                        : 'border-border bg-surface-2 hover:bg-surface-3',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-xl',
                        active ? 'bg-primary text-primary-fg' : 'bg-surface text-muted',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-extrabold text-text">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <Toggle
              checked={state0.settings.hideBalances}
              onChange={setHideBalances}
              label="Ocultar montos"
              description="Enmascara saldos en listas y gráficos."
            />
            <Toggle
              checked={(state0.settings.homeCards ?? HOME_CARD_DEFAULT).includes('calculator')}
              onChange={(checked) => {
                const currentCards = state0.settings.homeCards ?? HOME_CARD_DEFAULT;
                const nextCards: HomeCardId[] = checked
                  ? currentCards.includes('calculator')
                    ? currentCards
                    : [...currentCards, 'calculator']
                  : currentCards.filter((id) => id !== 'calculator');
                updateSettings({ showCalculatorOnHome: checked, homeCards: nextCards });
              }}
              label="Mostrar calculadora en Inicio"
              description="Calcula y comparte cobros desde Inicio."
            />
            <Toggle
              checked={state0.settings.showCasheaInSidebar !== false}
              onChange={(checked) => updateSettings({ showCasheaInSidebar: checked })}
              label="Mostrar Cashea en la barra lateral"
              description="Controla su acceso directo en el menú."
            />
          </div>
        </section>
      </div>

      {/* Monedas y tasas */}
      <section id="tasas" className="card scroll-mt-28 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-text">
              Monedas y tasas de cambio
            </h2>
            <p className="mt-0.5 text-sm font-medium text-muted">
              En cuentas internacionales, USD y USDT valen $1 entre sí; los bolívares se adaptan a
              la tasa oficial o paralelo que elijas.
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Código">
                <input
                  size={1}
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
                  size={1}
                  className="field h-10"
                  placeholder="Peso colombiano"
                  value={newName}
                  maxLength={30}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </Field>
              <Field label="Símbolo">
                <input
                  size={1}
                  className="field h-10"
                  placeholder="$ / COP$"
                  value={newSymbol}
                  maxLength={8}
                  onChange={(e) => setNewSymbol(e.target.value)}
                />
              </Field>
              <Field label="1 USD =">
                <input
                  size={1}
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

      {/* Invitar amigos */}
      <section id="invitar" className="card scroll-mt-28 p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <UserPlus className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight text-text">
                Invita a tus amigos
              </h2>
              <p className="mt-0.5 text-sm font-medium text-muted">
                Comparte Marea con tu familia, pareja o amigos para que lleven sus bolívares,
                dólares, USDT y cuotas de Cashea sin complicaciones.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void shareInvite()}>
              <Share2 className="size-3.5" aria-hidden="true" />
              Compartir invitación
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void copyInvite('link')}>
              {inviteCopied === 'link' ? (
                <Check className="size-3.5 text-positive" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {inviteCopied === 'link' ? 'Enlace copiado' : 'Copiar enlace'}
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 text-xs font-extrabold text-text transition-colors hover:border-primary/40 hover:text-primary"
            >
              WhatsApp
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-border bg-surface-2 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-xs font-semibold text-muted">
            <span className="font-extrabold text-text">Enlace oficial: </span>
            <span className="break-all text-primary">{appInviteUrl}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void copyInvite('msg')}>
            {inviteCopied === 'msg' ? (
              <Check className="size-3.5 text-positive" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {inviteCopied === 'msg' ? 'Mensaje copiado' : 'Copiar mensaje completo'}
          </Button>
        </div>
      </section>

      {/* Nube / Supabase */}
      <section id="respaldos" className="card scroll-mt-28 p-4 sm:p-6">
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

import { Archive, ArchiveRestore, Search, Trash2, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_BANKS,
  type BankPreset,
  getBankPreset,
  INTERNATIONAL_BANKS,
  NATIONAL_BANKS,
} from '../lib/banks';
import { ACCOUNT_ICON_OPTIONS, ACCOUNT_TYPES, COLOR_PALETTE } from '../lib/constants';
import { accountTransactionsCount } from '../lib/finance';
import { cn, formatMoney, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Account, AccountScope, AccountType } from '../types';
import { AccountIcon } from './AccountIcon';
import { BankLogo } from './BankLogo';
import { Button } from './ui/Button';
import { ColorPicker, Field, Segmented, Toggle } from './ui/Controls';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

const ACCOUNT_TYPE_KEYS = Object.keys(ACCOUNT_TYPES) as AccountType[];

export function AccountModal({
  open,
  onClose,
  account,
}: {
  open: boolean;
  onClose: () => void;
  account?: Account | null;
}) {
  const { state } = useApp();
  if (!state) return null;
  return (
    <AccountForm
      key={account?.id ?? 'new'}
      open={open}
      onClose={onClose}
      account={account ?? null}
    />
  );
}

function initialScopeFor(account: Account | null, baseCurrency: string): AccountScope {
  if (account?.scope) return account.scope;
  const preset = getBankPreset(account?.bankId);
  if (preset) return preset.scope;
  if (account) return account.currency === 'VES' ? 'national' : 'international';
  return baseCurrency === 'VES' ? 'national' : 'international';
}

function AccountForm({
  open,
  onClose,
  account,
}: {
  open: boolean;
  onClose: () => void;
  account: Account | null;
}) {
  const { state, saveAccount, deleteAccount, setAccountArchived, toast } = useApp();
  const appState = state!;
  const baseCurrency = appState.settings.baseCurrency;
  const enabledCurrencies = appState.settings.currencies.filter(
    (c) => c.enabled || c.code === account?.currency,
  );

  const initialScope = initialScopeFor(account, baseCurrency);
  const pickDefaultCurrency = (targetScope: AccountScope) => {
    const preferred = targetScope === 'national' ? 'VES' : 'USD';
    return (
      enabledCurrencies.find((c) => c.code === preferred)?.code ??
      enabledCurrencies[0]?.code ??
      baseCurrency
    );
  };

  const [scope, setScope] = useState<AccountScope>(initialScope);
  const [bankId, setBankId] = useState<string | undefined>(account?.bankId);
  const [bankQuery, setBankQuery] = useState('');
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'bank');
  const [currency, setCurrency] = useState(account?.currency ?? pickDefaultCurrency(initialScope));
  const [initialBalance, setInitialBalance] = useState(
    account ? String(account.initialBalance) : '',
  );
  const [color, setColor] = useState(account?.color ?? ACCOUNT_TYPES.bank.color);
  const [icon, setIcon] = useState(account?.icon ?? ACCOUNT_TYPES.bank.icon);
  const [includeInNetWorth, setIncludeInNetWorth] = useState(account?.includeInNetWorth ?? true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const txCount = account ? accountTransactionsCount(account.id, appState) : 0;
  const currencyLocked = Boolean(account && txCount > 0);

  const bankCatalog = scope === 'national' ? NATIONAL_BANKS : INTERNATIONAL_BANKS;
  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return bankCatalog;
    return bankCatalog.filter(
      (b) => b.name.toLowerCase().includes(q) || b.short.toLowerCase().includes(q),
    );
  }, [bankCatalog, bankQuery]);

  const handleScopeChange = (nextScope: AccountScope) => {
    setScope(nextScope);
    setBankQuery('');
    if (!account) {
      const wasPresetName = ALL_BANKS.some((b) => b.name === name.trim());
      if (wasPresetName) setName('');
      setBankId(undefined);
    } else if (bankId) {
      const preset = getBankPreset(bankId);
      if (preset && preset.scope !== nextScope) setBankId(undefined);
    }
    if (!currencyLocked) {
      setCurrency(pickDefaultCurrency(nextScope));
    }
  };

  const selectBank = (preset: BankPreset | null) => {
    if (!preset) {
      setBankId(undefined);
      return;
    }
    const prevPresetName = ALL_BANKS.some((b) => b.name === name.trim());
    if (!name.trim() || prevPresetName) {
      setName(preset.name);
    }
    setBankId(preset.id);
    setType(preset.type);
    setColor(preset.color);
    setIcon(ACCOUNT_TYPES[preset.type].icon);
    if (!currencyLocked) {
      const nextCurr =
        enabledCurrencies.find((c) => c.code === preset.defaultCurrency)?.code ?? currency;
      setCurrency(nextCurr);
    }
  };

  const handleTypeChange = (next: AccountType) => {
    setType(next);
    if (!account && !bankId) {
      setIcon(ACCOUNT_TYPES[next].icon);
      setColor(ACCOUNT_TYPES[next].color);
    }
  };

  const submit = () => {
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para la cuenta.');
      return;
    }
    const balance = parseAmount(initialBalance);
    if (!Number.isFinite(balance)) {
      setError('El saldo inicial no es válido.');
      return;
    }
    saveAccount(
      {
        name: name.trim(),
        type,
        scope,
        bankId,
        currency,
        initialBalance: balance,
        color,
        icon,
        includeInNetWorth,
      },
      account?.id,
    );
    toast(account ? 'Cuenta actualizada.' : 'Cuenta creada.', 'success');
    onClose();
  };

  const previewBalance = parseAmount(initialBalance);
  const typeMeta = ACCOUNT_TYPES[type];
  const selectedPreset = getBankPreset(bankId);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={account ? 'Editar cuenta' : 'Nueva cuenta'}
        subtitle={
          account
            ? 'Actualiza los datos de la cuenta.'
            : 'Elige si es nacional o internacional y selecciona tu banco o efectivo.'
        }
        size="lg"
        footer={
          <div className="flex items-center gap-2.5">
            {account && (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={account.archived ? 'Restaurar cuenta' : 'Archivar cuenta'}
                  title={account.archived ? 'Restaurar cuenta' : 'Archivar cuenta'}
                  className="h-11 w-11"
                  onClick={() => {
                    setAccountArchived(account.id, !account.archived);
                    toast(account.archived ? 'Cuenta restaurada.' : 'Cuenta archivada.', 'info');
                    onClose();
                  }}
                >
                  {account.archived ? (
                    <ArchiveRestore className="h-[18px] w-[18px]" />
                  ) : (
                    <Archive className="h-[18px] w-[18px]" />
                  )}
                </Button>
                <Button
                  variant="danger-soft"
                  size="icon"
                  aria-label="Eliminar cuenta"
                  title="Eliminar cuenta"
                  className="h-11 w-11"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </Button>
              </>
            )}
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1" onClick={submit}>
              {account ? 'Guardar cambios' : 'Crear cuenta'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Vista previa */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface-2 p-3.5">
            <AccountIcon icon={icon} bankId={bankId} color={color} size="lg" />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold text-text">
                {name.trim() || 'Nombre de la cuenta'}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-muted">
                {scope === 'national' ? 'Nacional' : 'Internacional'} ·{' '}
                {selectedPreset ? selectedPreset.name : typeMeta.label} · {currency}
              </div>
              <div className="mt-1 text-lg leading-tight font-extrabold tracking-tight text-text">
                {formatMoney(previewBalance, currency, appState.settings.currencies)}
              </div>
            </div>
          </div>

          {/* Ámbito: Nacional vs Internacional */}
          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Ámbito</div>
            <Segmented<AccountScope>
              label="Ámbito de la cuenta"
              value={scope}
              onChange={handleScopeChange}
              options={[
                { value: 'national', label: 'Nacional (Bs.)' },
                { value: 'international', label: 'Internacional ($)' },
              ]}
            />
          </div>

          {/* Selector de banco / plataforma / efectivo */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold tracking-wide text-muted">
                {scope === 'national'
                  ? 'Banco o efectivo (Venezuela)'
                  : 'Plataforma, banco o efectivo'}
              </span>
              {bankId && (
                <button
                  type="button"
                  onClick={() => selectBank(null)}
                  className="focus-ring cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-bold text-primary hover:bg-primary-soft"
                >
                  Usar icono libre
                </button>
              )}
            </div>

            <div className="relative mb-2">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                value={bankQuery}
                onChange={(e) => setBankQuery(e.target.value)}
                placeholder={
                  scope === 'national'
                    ? 'Buscar banco nacional (Banesco, Mercantil, BDV…)'
                    : 'Buscar plataforma (Zinli, Binance, PayPal, BofA…)'
                }
                aria-label="Buscar banco o plataforma"
                className="field h-9 rounded-xl pl-8 text-xs"
              />
            </div>

            <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface-2 p-2 sm:grid-cols-3">
              {filteredBanks.map((bank) => {
                const active = bankId === bank.id;
                return (
                  <button
                    key={bank.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectBank(bank)}
                    className={cn(
                      'focus-ring flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-left transition-all',
                      active
                        ? 'border-primary bg-surface shadow-xs'
                        : 'border-transparent bg-surface/65 hover:bg-surface',
                    )}
                  >
                    <BankLogo bankId={bank.id} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-xs font-bold text-text">
                      {bank.name}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={!bankId}
                onClick={() => selectBank(null)}
                className={cn(
                  'focus-ring flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-left transition-all',
                  !bankId
                    ? 'border-primary bg-surface shadow-xs'
                    : 'border-transparent bg-surface/65 hover:bg-surface',
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-muted">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-text">
                  Otro / libre
                </span>
              </button>
            </div>
          </div>

          <Field label="Nombre">
            <input
              className="field"
              placeholder="Ej. Banesco, Efectivo, Zinli, Ahorro USDT…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tipo de cuenta" hint={typeMeta.hint}>
              <Select
                aria-label="Tipo de cuenta"
                value={type}
                onChange={(v) => handleTypeChange(v as AccountType)}
                options={ACCOUNT_TYPE_KEYS.map((key) => ({
                  value: key,
                  label: ACCOUNT_TYPES[key].label,
                }))}
              />
            </Field>
            <Field
              label="Moneda"
              hint={
                currencyLocked
                  ? 'No se puede cambiar porque la cuenta ya tiene movimientos.'
                  : scope === 'national'
                    ? 'Las cuentas nacionales usan bolívares (VES) por defecto.'
                    : 'Por defecto en dólares (USD); puedes elegir USDT o EUR.'
              }
            >
              <Select
                aria-label="Moneda"
                value={currency}
                disabled={currencyLocked}
                onChange={setCurrency}
                options={enabledCurrencies.map((c) => ({
                  value: c.code,
                  label: `${c.code} · ${c.name}`,
                }))}
              />
            </Field>
          </div>

          <Field
            label={account ? 'Saldo inicial' : 'Saldo actual'}
            hint="Si es tarjeta de crédito o tienes una deuda en esta cuenta, usa un monto negativo (ej. -50)."
          >
            <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
              <span className="text-sm font-extrabold text-muted">
                {appState.settings.currencies.find((c) => c.code === currency)?.symbol ?? currency}
              </span>
              <input
                className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                placeholder="0,00"
                inputMode="decimal"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
              />
              <span className="text-xs font-bold text-faint">{currency}</span>
            </div>
          </Field>

          {!bankId && (
            <div>
              <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Icono</div>
              <div className="flex flex-wrap gap-2">
                {ACCOUNT_ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    aria-label={`Icono ${ic}`}
                    aria-pressed={icon === ic}
                    onClick={() => setIcon(ic)}
                    className={cn(
                      'focus-ring cursor-pointer rounded-xl border p-2 transition-all',
                      icon === ic
                        ? 'border-primary bg-primary-soft'
                        : 'border-border bg-surface-2 hover:bg-surface-3',
                    )}
                  >
                    <AccountIcon icon={ic} color={color} size="sm" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Color</div>
            <ColorPicker colors={COLOR_PALETTE} value={color} onChange={setColor} />
          </div>

          <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3">
            <Toggle
              checked={includeInNetWorth}
              onChange={setIncludeInNetWorth}
              label="Incluir en el saldo total"
              description="Desactívalo para cuentas de paso o dinero que no quieres sumar a tu total."
            />
          </div>

          {error && (
            <div
              role="alert"
              ref={revealFormError}
              className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger"
            >
              {error}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`¿Eliminar "${account?.name}"?`}
        message={
          txCount > 0
            ? `Esta cuenta tiene ${txCount} movimiento${txCount === 1 ? '' : 's'} registrado${txCount === 1 ? '' : 's'}. Al eliminarla también se borrarán esos movimientos y afectará tus balances.`
            : 'Se eliminará esta cuenta permanentemente.'
        }
        confirmLabel="Sí, eliminar"
        onConfirm={() => {
          if (account) {
            deleteAccount(account.id);
            toast('Cuenta eliminada.', 'info');
            onClose();
          }
        }}
      />
    </>
  );
}

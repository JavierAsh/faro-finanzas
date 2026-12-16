import { Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ACCOUNT_ICON_OPTIONS, ACCOUNT_TYPES, COLOR_PALETTE } from '../lib/constants';
import { accountTransactionsCount } from '../lib/finance';
import { cn, formatMoney, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Account, AccountType } from '../types';
import { AccountIcon } from './AccountIcon';
import { Button } from './ui/Button';
import { ColorPicker, Field, Toggle } from './ui/Controls';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';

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

  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'bank');
  const [currency, setCurrency] = useState(account?.currency ?? baseCurrency);
  const [initialBalance, setInitialBalance] = useState(
    account ? String(account.initialBalance) : '',
  );
  const [color, setColor] = useState(account?.color ?? ACCOUNT_TYPES.bank.color);
  const [icon, setIcon] = useState(account?.icon ?? ACCOUNT_TYPES.bank.icon);
  const [includeInNetWorth, setIncludeInNetWorth] = useState(account?.includeInNetWorth ?? true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const txCount = account ? accountTransactionsCount(account.id, appState) : 0;

  const handleTypeChange = (next: AccountType) => {
    setType(next);
    if (!account) {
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

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={account ? 'Editar cuenta' : 'Nueva cuenta'}
        subtitle={
          account
            ? 'Actualiza los datos de la cuenta.'
            : 'Agrega un banco, efectivo, billetera digital o cripto.'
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
            <AccountIcon icon={icon} color={color} size="lg" />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold text-text">
                {name.trim() || 'Nombre de la cuenta'}
              </div>
              <div className="mt-0.5 text-[11.5px] font-semibold text-muted">
                {typeMeta.label} · {currency}
              </div>
              <div className="mt-1 text-lg leading-tight font-extrabold tracking-tight text-text">
                {formatMoney(previewBalance, currency, appState.settings.currencies)}
              </div>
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
              <select
                className="field"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as AccountType)}
              >
                {ACCOUNT_TYPE_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {ACCOUNT_TYPES[key].label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Moneda"
              hint={
                account && txCount > 0
                  ? 'No se puede cambiar porque la cuenta ya tiene movimientos.'
                  : 'Moneda en la que llevas esta cuenta.'
              }
            >
              <select
                className="field"
                value={currency}
                disabled={Boolean(account && txCount > 0)}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {enabledCurrencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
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

          <div>
            <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">Color</div>
            <ColorPicker colors={COLOR_PALETTE} value={color} onChange={setColor} />
          </div>

          <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3">
            <Toggle
              checked={includeInNetWorth}
              onChange={setIncludeInNetWorth}
              label="Incluir en el patrimonio neto"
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
        onConfirm={() => {
          if (account && txCount === 0) {
            const ok = deleteAccount(account.id);
            if (ok) {
              toast('Cuenta eliminada.', 'info');
              onClose();
            }
          }
        }}
        title="Eliminar cuenta"
        message={
          txCount > 0
            ? 'Esta cuenta tiene movimientos asociados, así que no se puede eliminar. Puedes archivarla para ocultarla sin perder tu historial.'
            : 'Se eliminará la cuenta y los recurrentes asociados. Esta acción no se puede deshacer.'
        }
        confirmLabel={txCount > 0 ? 'Entendido' : 'Sí, eliminar'}
        cancelLabel={txCount > 0 ? 'Cerrar' : 'Cancelar'}
      />
    </>
  );
}

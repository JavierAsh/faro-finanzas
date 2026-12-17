import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { debtPaid, debtRemaining, formatDateShort, todayISO } from '../lib/finance';
import { convert, formatMoney, getCurrency, parseAmount, roundTo } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Debt, DebtType } from '../types';
import { AccountIcon } from './AccountIcon';
import { CurrencyFlag } from './CurrencyFlag';
import { Button } from './ui/Button';
import { Field, Segmented } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

/* ------------------------------- Crear / editar deuda ------------------------------- */

export function DebtModal({
  open,
  onClose,
  debt,
  defaultType,
}: {
  open: boolean;
  onClose: () => void;
  debt?: Debt | null;
  defaultType: DebtType;
}) {
  const { state } = useApp();
  if (!state) return null;
  return (
    <DebtForm
      key={debt?.id ?? `new-${defaultType}`}
      open={open}
      onClose={onClose}
      debt={debt ?? null}
      defaultType={defaultType}
    />
  );
}

function DebtForm({
  open,
  onClose,
  debt,
  defaultType,
}: {
  open: boolean;
  onClose: () => void;
  debt: Debt | null;
  defaultType: DebtType;
}) {
  const { state, saveDebt, deleteDebt, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const enabled = currencies.filter((c) => c.enabled || c.code === debt?.currency);

  const [type, setType] = useState<DebtType>(debt?.type ?? defaultType);
  const [person, setPerson] = useState(debt?.person ?? '');
  const [description, setDescription] = useState(debt?.description ?? '');
  const [amountStr, setAmountStr] = useState(debt ? String(debt.amount) : '');
  const [currency, setCurrency] = useState(debt?.currency ?? appState.settings.baseCurrency);
  const [date, setDate] = useState(debt?.date ?? todayISO());
  const [dueDate, setDueDate] = useState(debt?.dueDate ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const amount = parseAmount(amountStr);
  const symbol = getCurrency(currency, currencies).symbol;

  const submit = () => {
    setError(null);
    if (!person.trim()) {
      setError(type === 'receivable' ? 'Escribe quién te debe.' : 'Escribe a quién le debes.');
      return;
    }
    if (!(amount > 0)) {
      setError('El monto debe ser mayor que cero.');
      return;
    }
    if (debt && amount < debtPaid(debt) - 0.005) {
      setError(
        `El monto no puede ser menor que lo ya pagado (${formatMoney(debtPaid(debt), debt.currency, currencies)}).`,
      );
      return;
    }
    if (!date) {
      setError('Selecciona la fecha.');
      return;
    }
    if (dueDate && dueDate < date) {
      setError('La fecha de vencimiento no puede ser anterior a la fecha de inicio.');
      return;
    }
    saveDebt(
      {
        type,
        person: person.trim(),
        description: description.trim() || undefined,
        amount,
        currency,
        date,
        dueDate: dueDate || undefined,
      },
      debt?.id,
    );
    toast(
      debt
        ? 'Registro actualizado.'
        : type === 'receivable'
          ? 'Cobro pendiente creado.'
          : 'Deuda creada.',
      'success',
    );
    onClose();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          debt ? 'Editar registro' : type === 'receivable' ? 'Nuevo cobro pendiente' : 'Nueva deuda'
        }
        subtitle={
          type === 'receivable'
            ? 'Alguien te debe dinero. Lleva el control de lo que te van pagando.'
            : 'Registra lo que debes y ve abonando poco a poco.'
        }
        size="lg"
        footer={
          <div className="flex items-center gap-2.5">
            {debt && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar registro"
                className="h-11 w-11"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-[18px] w-[18px]" />
              </Button>
            )}
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1" onClick={submit}>
              {debt ? 'Guardar cambios' : type === 'receivable' ? 'Crear cobro' : 'Crear deuda'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Segmented<DebtType>
            value={type}
            onChange={(next) => {
              setType(next);
              setError(null);
            }}
            options={[
              { value: 'receivable', label: 'Me deben' },
              { value: 'payable', label: 'Debo' },
            ]}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={type === 'receivable' ? '¿Quién te debe?' : '¿A quién le debes?'}>
              <input
                className="field"
                placeholder="Nombre de la persona o tienda"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                maxLength={60}
              />
            </Field>
            <Field label="Descripción (opcional)">
              <input
                className="field"
                placeholder="Ej. Préstamo, celular a crédito…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={100}
              />
            </Field>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Monto total">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
                <span className="text-sm font-extrabold text-muted">{symbol}</span>
                <input
                  className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                  placeholder="0,00"
                  inputMode="decimal"
                  aria-label="Monto total"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                />
              </div>
            </Field>
            <Field label="Moneda">
              <Select
                aria-label="Moneda"
                value={currency}
                onChange={setCurrency}
                options={enabled.map((c) => ({
                  value: c.code,
                  label: c.code,
                  hint: c.name,
                  icon: <CurrencyFlag code={c.code} className="size-4" />,
                }))}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Fecha de inicio">
              <DatePicker aria-label="Fecha de inicio" value={date} onChange={setDate} />
            </Field>
            <Field label="Vencimiento (opcional)">
              <DatePicker
                aria-label="Vencimiento"
                value={dueDate}
                onChange={setDueDate}
                allowClear
                placeholder="Sin vencimiento"
              />
            </Field>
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
          if (debt) {
            deleteDebt(debt.id);
            toast('Registro eliminado.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar registro"
        message="Se eliminará este registro y su historial de pagos. Los movimientos ya registrados en tus cuentas se mantienen."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}

/* ------------------------------- Registrar pago / cobro ------------------------------- */

export function DebtPaymentModal({
  open,
  onClose,
  debt,
}: {
  open: boolean;
  onClose: () => void;
  debt: Debt | null;
}) {
  const { state } = useApp();
  if (!state || !debt) return null;
  return (
    <DebtPaymentForm
      key={`${debt.id}-${open ? 'open' : 'closed'}`}
      open={open}
      onClose={onClose}
      debt={debt}
    />
  );
}

function DebtPaymentForm({
  open,
  onClose,
  debt,
}: {
  open: boolean;
  onClose: () => void;
  debt: Debt;
}) {
  const { state, addDebtPayment, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const activeAccounts = appState.accounts.filter((a) => !a.archived);
  const remaining = debtRemaining(debt);
  const paid = debtPaid(debt);
  const symbol = getCurrency(debt.currency, currencies).symbol;
  const isReceivable = debt.type === 'receivable';

  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(todayISO());
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const amount = parseAmount(amountStr);
  const selectedAccount = activeAccounts.find((a) => a.id === accountId);

  const convertedToAccount =
    selectedAccount && amount > 0
      ? roundTo(convert(amount, debt.currency, selectedAccount.currency, currencies), 2)
      : 0;

  const submit = () => {
    setError(null);
    if (!(amount > 0)) {
      setError('Escribe un monto mayor que cero.');
      return;
    }
    if (amount > remaining + 0.005) {
      setError(
        `El monto no puede superar lo pendiente (${formatMoney(remaining, debt.currency, currencies)}).`,
      );
      return;
    }
    if (!date) {
      setError('Selecciona una fecha.');
      return;
    }
    const ok = addDebtPayment(debt.id, {
      amount,
      date,
      note,
      accountId: accountId || undefined,
    });
    if (ok) {
      toast(
        isReceivable ? `Cobro registrado a ${debt.person}.` : `Abono registrado a ${debt.person}.`,
        'success',
      );
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isReceivable ? `Registrar cobro de ${debt.person}` : `Abonar a ${debt.person}`}
      subtitle={
        isReceivable
          ? `Pendiente por cobrar: ${formatMoney(remaining, debt.currency, currencies)}`
          : `Pendiente por pagar: ${formatMoney(remaining, debt.currency, currencies)}`
      }
      size="md"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="h-11 flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="h-11 flex-1" onClick={submit}>
            {isReceivable ? 'Registrar cobro' : 'Registrar abono'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12.5px] font-bold tracking-wide text-muted">Monto</span>
            <button
              type="button"
              onClick={() => setAmountStr(String(remaining))}
              className="cursor-pointer rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-extrabold text-primary transition-colors hover:bg-primary-soft"
            >
              {isReceivable ? 'Cobrar todo' : 'Pagar todo'}
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface-2 px-4 py-2 transition-colors focus-within:border-primary focus-within:bg-surface">
            <span className="text-2xl font-extrabold text-muted">{symbol}</span>
            <input
              className="w-full bg-transparent py-1.5 text-[28px] font-extrabold tracking-tight text-text outline-none placeholder:text-faint"
              placeholder="0,00"
              inputMode="decimal"
              aria-label="Monto"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
            />
            <span className="text-xs font-bold text-faint">{debt.currency}</span>
          </div>
          <div className="mt-1.5 text-[11.5px] font-semibold text-faint">
            Pagado hasta ahora: {formatMoney(paid, debt.currency, currencies)} de{' '}
            {formatMoney(debt.amount, debt.currency, currencies)}
          </div>
        </div>

        <Field
          label={isReceivable ? 'Depositar en cuenta (opcional)' : 'Pagar desde cuenta (opcional)'}
          hint={
            selectedAccount
              ? `Se registrará un ${isReceivable ? 'ingreso' : 'egreso'} de ${formatMoney(convertedToAccount, selectedAccount.currency, currencies)} en "${selectedAccount.name}".`
              : 'Si no eliges cuenta, solo se descuenta la deuda sin afectar tus saldos.'
          }
        >
          <Select
            aria-label={isReceivable ? 'Depositar en cuenta' : 'Pagar desde cuenta'}
            value={accountId}
            onChange={setAccountId}
            options={[
              { value: '', label: 'No afectar cuentas (solo registrar)' },
              ...activeAccounts.map((a) => ({
                value: a.id,
                label: a.name,
                hint: a.currency,
                icon: <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />,
              })),
            ]}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Fecha">
            <DatePicker aria-label="Fecha" value={date} onChange={setDate} />
          </Field>
          <Field label="Nota (opcional)">
            <input
              className="field"
              placeholder="Ej. Abono quincenal"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={90}
            />
          </Field>
        </div>

        {debt.dueDate && (
          <p className="text-[11.5px] font-semibold text-faint">
            Vencimiento: {formatDateShort(debt.dueDate)}
          </p>
        )}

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
  );
}

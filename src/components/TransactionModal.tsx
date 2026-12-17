import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Landmark,
  Mic,
  MicOff,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import { computeWarrantyExpiry, todayISO } from '../lib/finance';
import { deleteReceipt, saveReceipt } from '../lib/receipts';
import {
  cn,
  convert,
  formatMoney,
  formatRate,
  getCurrency,
  parseAmount,
  roundTo,
} from '../lib/utils';
import { parseVoiceTransaction } from '../lib/voice';
import { type TransactionInput, useApp } from '../store/AppProvider';
import type { Transaction, TxType } from '../types';
import { AccountIcon, CategoryIcon } from './AccountIcon';
import { ReceiptAttachment } from './ReceiptAttachment';
import { Button } from './ui/Button';
import { Field, Segmented, Toggle } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  draft?: Partial<TransactionInput> | null;
}

export function TransactionModal({ open, onClose, transaction, draft }: TransactionModalProps) {
  const { state } = useApp();
  if (!open || !state) return null;
  const draftKey = draft
    ? `draft-${draft.type ?? ''}-${draft.amount ?? ''}-${draft.accountId ?? ''}-${draft.note ?? ''}`
    : 'new';
  return (
    <TransactionForm
      key={transaction?.id ?? draftKey}
      transaction={transaction ?? null}
      draft={draft ?? null}
      onClose={onClose}
    />
  );
}

function TransactionForm({
  transaction,
  draft,
  onClose,
}: {
  transaction: Transaction | null;
  draft: Partial<TransactionInput> | null;
  onClose: () => void;
}) {
  const { state, saveTransaction, deleteTransaction, setTransactionHasReceipt, toast } = useApp();
  const navigate = useNavigate();

  const appState = state!;
  const allAccounts = appState.accounts;
  const categories = appState.categories;
  const currencies = appState.settings.currencies;
  const existingWarranty = transaction?.warrantyId
    ? (appState.warranties ?? []).find((w) => w.id === transaction.warrantyId)
    : undefined;

  const accounts = allAccounts.filter(
    (a) => !a.archived || a.id === transaction?.accountId || a.id === transaction?.toAccountId,
  );
  const activeAccounts = allAccounts.filter((a) => !a.archived);
  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  const initType: TxType = transaction?.type ?? draft?.type ?? 'expense';
  const initAccountId = transaction?.accountId ?? draft?.accountId ?? activeAccounts[0]?.id ?? '';
  const initToId =
    transaction?.toAccountId ??
    draft?.toAccountId ??
    (initType === 'transfer' ? (activeAccounts.find((a) => a.id !== initAccountId)?.id ?? '') : '');
  const initCats = initType === 'income' ? incomeCats : expenseCats;
  const initCategoryId = transaction?.categoryId ?? draft?.categoryId ?? initCats[0]?.id ?? '';

  const [type, setType] = useState<TxType>(initType);
  const [amountStr, setAmountStr] = useState(
    transaction
      ? String(transaction.amount)
      : draft?.amount && draft.amount > 0
        ? String(draft.amount)
        : '',
  );
  const [accountId, setAccountId] = useState(initAccountId);
  const [toAccountId, setToAccountId] = useState(initToId);
  const [toAmountStr, setToAmountStr] = useState(
    transaction?.type === 'transfer' && transaction.toAmount !== undefined
      ? String(transaction.toAmount)
      : draft?.type === 'transfer' && draft.toAmount !== undefined
        ? String(draft.toAmount)
        : '',
  );
  const [categoryId, setCategoryId] = useState(initCategoryId);
  const [date, setDate] = useState(transaction?.date ?? draft?.date ?? todayISO());
  const [note, setNote] = useState(transaction?.note ?? draft?.note ?? '');
  const [hasWarranty, setHasWarranty] = useState(Boolean(existingWarranty));
  const [warrantyProduct, setWarrantyProduct] = useState(existingWarranty?.product ?? '');
  const [warrantyStore, setWarrantyStore] = useState(existingWarranty?.store ?? '');
  const [warrantyMonths, setWarrantyMonths] = useState(existingWarranty?.months ?? 12);
  const [warrantyExpiresAt, setWarrantyExpiresAt] = useState(
    existingWarranty?.expiresAt ??
      computeWarrantyExpiry(transaction?.date ?? draft?.date ?? todayISO(), 12),
  );
  const [warrantySerial, setWarrantySerial] = useState(existingWarranty?.serialOrInvoice ?? '');
  const [pendingReceipt, setPendingReceipt] = useState<File | null>(null);
  const [removedReceipt, setRemovedReceipt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const applySpokenPhrase = (text: string) => {
    const parsed = parseVoiceTransaction(text, {
      accounts: allAccounts,
      categories,
      currencies,
    });
    setType(parsed.type);
    if (parsed.accountId) setAccountId(parsed.accountId);
    if (parsed.amount > 0) setAmountStr(String(parsed.amount));
    if (parsed.type === 'transfer') {
      if (parsed.toAccountId) setToAccountId(parsed.toAccountId);
      if (parsed.toAmount && parsed.toAmount > 0) setToAmountStr(String(parsed.toAmount));
    } else if (parsed.categoryId) {
      setCategoryId(parsed.categoryId);
    }
    setDate(parsed.date);
    if (parsed.note) setNote(parsed.note);
    setError(null);
  };

  const {
    supported: speechSupported,
    listening,
    interimTranscript,
    transcript: speechTranscript,
    error: speechError,
    start: startSpeech,
    stop: stopSpeech,
  } = useSpeechDictation({
    lang: 'es-VE',
    onFinalTranscript: applySpokenPhrase,
  });

  const visibleCats = type === 'income' ? incomeCats : expenseCats;
  const fromAccount = accounts.find((a) => a.id === accountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);

  const recalcTo = (nextAmountStr: string, fromId: string, toId: string) => {
    const from = allAccounts.find((a) => a.id === fromId);
    const to = allAccounts.find((a) => a.id === toId);
    if (!from || !to) {
      setToAmountStr('');
      return;
    }
    const value = parseAmount(nextAmountStr);
    if (value <= 0) {
      setToAmountStr('');
      return;
    }
    const converted =
      from.currency === to.currency
        ? value
        : convert(value, from.currency, to.currency, currencies);
    setToAmountStr(String(roundTo(converted, 2)));
  };

  const handleTypeChange = (next: TxType) => {
    setType(next);
    setError(null);
    if (next === 'transfer') {
      let dest = toAccountId;
      if (!dest || dest === accountId) {
        dest = activeAccounts.find((a) => a.id !== accountId)?.id ?? '';
      }
      setToAccountId(dest);
      recalcTo(amountStr, accountId, dest);
    } else {
      const cats = next === 'income' ? incomeCats : expenseCats;
      if (!cats.some((c) => c.id === categoryId)) {
        setCategoryId(cats[0]?.id ?? '');
      }
    }
  };

  const handleAmountChange = (value: string) => {
    setAmountStr(value);
    if (type === 'transfer') recalcTo(value, accountId, toAccountId);
  };

  const handleAccountChange = (id: string) => {
    setAccountId(id);
    if (type === 'transfer') {
      let dest = toAccountId;
      if (dest === id) dest = activeAccounts.find((a) => a.id !== id)?.id ?? '';
      setToAccountId(dest);
      recalcTo(amountStr, id, dest);
    }
  };

  const handleToAccountChange = (id: string) => {
    setToAccountId(id);
    recalcTo(amountStr, accountId, id);
  };

  const amount = parseAmount(amountStr);
  const toAmount = parseAmount(toAmountStr);
  const symbol = fromAccount ? getCurrency(fromAccount.currency, currencies).symbol : '$';
  const destSymbol = toAccount ? getCurrency(toAccount.currency, currencies).symbol : '$';
  const noAccounts = accounts.length === 0;

  const submit = async () => {
    if (saving) return;
    setError(null);
    if (noAccounts) {
      setError('Primero crea una cuenta para poder registrar movimientos.');
      return;
    }
    if (!fromAccount) {
      setError('Selecciona una cuenta.');
      return;
    }
    if (!(amount > 0)) {
      setError('Escribe un monto mayor que cero.');
      return;
    }
    if (!date) {
      setError('Selecciona una fecha.');
      return;
    }
    if (type === 'expense' && hasWarranty) {
      if (!(warrantyProduct.trim() || note.trim())) {
        setError('Escribe el nombre del producto para registrar la garantía.');
        return;
      }
      if (!warrantyExpiresAt || warrantyExpiresAt < date) {
        setError('La fecha de vencimiento de la garantía debe ser posterior a la compra.');
        return;
      }
    }

    let savedId = '';
    if (type === 'transfer') {
      if (!toAccount) {
        setError('Selecciona la cuenta de destino.');
        return;
      }
      if (toAccount.id === fromAccount.id) {
        setError('La cuenta de destino debe ser distinta a la de origen.');
        return;
      }
      if (!(toAmount > 0)) {
        setError('El monto a recibir debe ser mayor que cero.');
        return;
      }
      savedId = saveTransaction(
        {
          type: 'transfer',
          amount,
          currency: fromAccount.currency,
          accountId: fromAccount.id,
          toAccountId: toAccount.id,
          toAmount,
          toCurrency: toAccount.currency,
          date,
          note,
        },
        transaction?.id,
      );
    } else {
      if (!categoryId) {
        setError('Selecciona una categoría.');
        return;
      }
      const warrantyPayload =
        type === 'expense' && hasWarranty
          ? {
              product: (warrantyProduct.trim() || note.trim()).slice(0, 80),
              store: warrantyStore.trim() || undefined,
              purchaseDate: date,
              months: warrantyMonths,
              expiresAt: warrantyExpiresAt,
              serialOrInvoice: warrantySerial.trim() || undefined,
            }
          : existingWarranty
            ? null
            : undefined;

      savedId = saveTransaction(
        {
          type,
          amount,
          currency: fromAccount.currency,
          accountId: fromAccount.id,
          categoryId,
          date,
          note,
          warranty: warrantyPayload,
        },
        transaction?.id,
      );
    }

    if (savedId) {
      if (pendingReceipt) {
        setSaving(true);
        const rec = await saveReceipt(savedId, pendingReceipt);
        setTransactionHasReceipt(savedId, Boolean(rec));
        setSaving(false);
      } else if (removedReceipt && transaction?.hasReceipt) {
        await deleteReceipt(savedId);
        setTransactionHasReceipt(savedId, false);
      }
    }

    toast(transaction ? 'Movimiento actualizado.' : 'Movimiento registrado.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={transaction ? 'Editar movimiento' : 'Nuevo movimiento'}
        subtitle={
          transaction
            ? 'Cambia cualquier detalle y guarda.'
            : 'Registra un egreso, ingreso o transferencia.'
        }
        size="lg"
        footer={
          noAccounts ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => {
                onClose();
                navigate('/accounts');
              }}
            >
              Ir a Cuentas
            </Button>
          ) : (
            <div className="flex items-center gap-2.5">
              {transaction && (
                <Button
                  variant="danger-soft"
                  size="icon"
                  aria-label="Eliminar movimiento"
                  onClick={() => setConfirmDelete(true)}
                  className="h-11 w-11"
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </Button>
              )}
              <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
                Cancelar
              </Button>
              <Button className="h-11 flex-1" onClick={() => void submit()} disabled={saving}>
                {saving ? 'Guardando…' : transaction ? 'Guardar cambios' : 'Guardar movimiento'}
              </Button>
            </div>
          )
        }
      >
        {noAccounts ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface-2 px-4 py-8 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-2 text-base font-extrabold text-text">Aún no tienes cuentas</h3>
            <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-muted">
              Crea tu primera cuenta (banco, efectivo, Zinli, USDT…) para empezar a registrar
              movimientos.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {!transaction && speechSupported && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-2 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-extrabold text-text">
                    {listening
                      ? 'Escuchando… di monto, concepto y cuenta'
                      : speechTranscript
                        ? `Dictado: "${speechTranscript}"`
                        : 'Rellena con tu voz en un toque'}
                  </div>
                  {interimTranscript && (
                    <div className="mt-0.5 truncate text-[11px] font-semibold text-primary">
                      {interimTranscript}
                    </div>
                  )}
                  {speechError && (
                    <div className="mt-0.5 text-[11px] font-semibold text-amber">{speechError}</div>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={listening ? 'danger-soft' : 'soft'}
                  onClick={() => (listening ? stopSpeech() : startSpeech())}
                >
                  {listening ? (
                    <>
                      <MicOff className="size-3.5" aria-hidden="true" />
                      Detener
                    </>
                  ) : (
                    <>
                      <Mic className="size-3.5" aria-hidden="true" />
                      Dictar
                    </>
                  )}
                </Button>
              </div>
            )}

            <Segmented<TxType>
              value={type}
              onChange={handleTypeChange}
              options={[
                { value: 'expense', label: 'Egreso', icon: <ArrowUpRight className="h-4 w-4" /> },
                { value: 'income', label: 'Ingreso', icon: <ArrowDownLeft className="h-4 w-4" /> },
                {
                  value: 'transfer',
                  label: 'Transferencia',
                  icon: <ArrowLeftRight className="h-4 w-4" />,
                },
              ]}
            />

            <div className="rounded-2xl border border-border bg-surface-2 px-4 py-3.5 transition-colors focus-within:border-primary focus-within:bg-surface focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_16%,transparent)]">
              <div className="mb-0.5 text-[11px] font-bold tracking-wider text-faint uppercase">
                {type === 'transfer' ? 'Monto a enviar' : 'Monto'}
                {fromAccount ? ` · ${fromAccount.name}` : ''}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="shrink-0 text-2xl font-extrabold text-muted">{symbol}</span>
                <input
                  value={amountStr}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  inputMode="decimal"
                  placeholder="0,00"
                  aria-label="Monto"
                  className="w-full min-w-0 bg-transparent text-[32px] leading-tight font-extrabold tracking-tight text-text outline-none placeholder:text-faint"
                />
              </div>
            </div>

            <div className={cn('grid gap-3', type === 'transfer' ? 'grid-cols-2' : 'grid-cols-1')}>
              <Field label={type === 'transfer' ? 'Desde' : 'Cuenta'}>
                <Select
                  aria-label={type === 'transfer' ? 'Cuenta de origen' : 'Cuenta'}
                  value={accountId}
                  onChange={handleAccountChange}
                  options={accounts.map((a) => ({
                    value: a.id,
                    label: a.name,
                    hint: a.currency,
                    icon: <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />,
                  }))}
                />
              </Field>
              {type === 'transfer' && (
                <Field label="Hacia">
                  <Select
                    aria-label="Cuenta de destino"
                    value={toAccountId}
                    onChange={handleToAccountChange}
                    placeholder="Selecciona…"
                    options={accounts
                      .filter((a) => a.id !== accountId)
                      .map((a) => ({
                        value: a.id,
                        label: a.name,
                        hint: a.currency,
                        icon: (
                          <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />
                        ),
                      }))}
                  />
                </Field>
              )}
            </div>

            {type === 'transfer' && fromAccount && toAccount && (
              <div className="rounded-2xl border border-info/20 bg-info-soft px-4 py-3">
                {fromAccount.currency !== toAccount.currency ? (
                  <>
                    <div className="mb-2 flex items-center justify-between text-[11.5px] font-bold text-info">
                      <span>
                        1 {fromAccount.currency} ={' '}
                        {formatRate(
                          convert(1, fromAccount.currency, toAccount.currency, currencies),
                        )}{' '}
                        {toAccount.currency}
                      </span>
                      <span className="opacity-80">Tasa actual</span>
                    </div>
                    <label className="block">
                      <span className="mb-1 block text-[12px] font-bold text-muted">
                        Monto que llega a {toAccount.name}
                      </span>
                      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                        <span className="text-sm font-extrabold text-muted">{destSymbol}</span>
                        <input
                          value={toAmountStr}
                          onChange={(e) => setToAmountStr(e.target.value)}
                          inputMode="decimal"
                          aria-label="Monto a recibir"
                          className="w-full bg-transparent text-lg font-extrabold text-text outline-none"
                        />
                        <span className="text-xs font-bold text-faint">{toAccount.currency}</span>
                      </div>
                    </label>
                  </>
                ) : (
                  <p className="text-[12.5px] font-semibold text-info">
                    Misma moneda: llegará el mismo monto a {toAccount.name}.
                  </p>
                )}
              </div>
            )}

            {type !== 'transfer' && (
              <div>
                <div className="mb-1.5 text-[12.5px] font-bold tracking-wide text-muted">
                  Categoría
                </div>
                {visibleCats.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border px-4 py-3 text-sm font-medium text-muted">
                    No hay categorías de {type === 'income' ? 'ingresos' : 'egresos'}.
                  </div>
                ) : (
                  <div className="grid max-h-[232px] grid-cols-3 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-4 md:grid-cols-5">
                    {visibleCats.map((c) => {
                      const selected = c.id === categoryId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCategoryId(c.id)}
                          aria-pressed={selected}
                          className={cn(
                            'focus-ring flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center transition-all',
                            selected
                              ? 'border-primary bg-primary-soft text-primary'
                              : 'border-border bg-surface-2 text-muted hover:bg-surface-3 hover:text-text',
                          )}
                        >
                          <CategoryIcon icon={c.emoji} className="size-5" />
                          <span className="line-clamp-2 text-[11px] leading-tight font-bold">
                            {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Fecha">
                <DatePicker
                  aria-label="Fecha"
                  value={date}
                  onChange={(nextDate) => {
                    setDate(nextDate);
                    if (hasWarranty && warrantyMonths > 0 && nextDate) {
                      setWarrantyExpiresAt(computeWarrantyExpiry(nextDate, warrantyMonths));
                    }
                  }}
                />
              </Field>
              <Field label="Nota (opcional)">
                <input
                  className="field"
                  placeholder="Ej. Mercado semanal"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={120}
                />
              </Field>
            </div>

            {type === 'expense' && (
              <div className="rounded-2xl border border-border bg-surface-2/80 p-3.5 space-y-3">
                <Toggle
                  checked={hasWarranty}
                  onChange={(next) => {
                    setHasWarranty(next);
                    if (next && !warrantyProduct.trim() && note.trim()) {
                      setWarrantyProduct(note.trim());
                    }
                  }}
                  label="Gestionar garantía de producto"
                  description="Guarda vencimiento, tienda y serial en la sección Garantías."
                />
                {hasWarranty && (
                  <div className="space-y-3 border-t border-border/70 pt-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Field label="Producto con garantía">
                        <input
                          className="field"
                          placeholder={note.trim() || 'Ej. Cafetera, teléfono…'}
                          value={warrantyProduct}
                          onChange={(e) => setWarrantyProduct(e.target.value)}
                          maxLength={80}
                        />
                      </Field>
                      <Field label="Comercio / tienda (opcional)">
                        <input
                          className="field"
                          placeholder="Nombre de la tienda"
                          value={warrantyStore}
                          onChange={(e) => setWarrantyStore(e.target.value)}
                          maxLength={60}
                        />
                      </Field>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[1, 3, 6, 12, 24].map((m) => (
                        <button
                          key={m}
                          type="button"
                          aria-pressed={warrantyMonths === m}
                          onClick={() => {
                            setWarrantyMonths(m);
                            setWarrantyExpiresAt(computeWarrantyExpiry(date, m));
                          }}
                          className={cn(
                            'focus-ring cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors',
                            warrantyMonths === m
                              ? 'border-primary bg-primary text-primary-fg'
                              : 'border-border bg-surface text-muted hover:text-text',
                          )}
                        >
                          {m === 12 ? '1 año' : m === 24 ? '2 años' : `${m} m`}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Field label="Vence el">
                        <DatePicker
                          aria-label="Vencimiento de garantía"
                          value={warrantyExpiresAt}
                          onChange={(d) => {
                            setWarrantyMonths(0);
                            setWarrantyExpiresAt(d);
                          }}
                        />
                      </Field>
                      <Field label="Factura o serial (opcional)">
                        <input
                          className="field"
                          placeholder="Ej. FAC-2041"
                          value={warrantySerial}
                          onChange={(e) => setWarrantySerial(e.target.value)}
                          maxLength={60}
                        />
                      </Field>
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                      <ShieldCheck className="size-3.5 text-positive" aria-hidden="true" />
                      Recibirás aviso 15 días antes de que venza en Recordatorios.
                    </p>
                  </div>
                )}
              </div>
            )}

            <ReceiptAttachment
              transactionId={transaction?.id}
              hasExistingReceipt={transaction?.hasReceipt}
              pendingFile={pendingReceipt}
              removedExisting={removedReceipt}
              onSelectFile={(file) => {
                setPendingReceipt(file);
                setRemovedReceipt(false);
              }}
              onRemove={() => {
                setPendingReceipt(null);
                setRemovedReceipt(true);
              }}
            />

            {error && (
              <div
                role="alert"
                ref={revealFormError}
                className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-bold text-danger"
              >
                {error}
              </div>
            )}
            {!error &&
              type === 'transfer' &&
              fromAccount &&
              toAccount &&
              fromAccount.currency !== toAccount.currency &&
              amount > 0 && (
                <p className="text-center text-[12px] font-semibold text-faint">
                  Enviando {formatMoney(amount, fromAccount.currency, currencies)} · Recibiendo{' '}
                  {formatMoney(toAmount, toAccount.currency, currencies)}
                </p>
              )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (transaction) {
            deleteTransaction(transaction.id);
            toast('Movimiento eliminado.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar movimiento"
        message="Esta acción quitará el movimiento del historial y recalculará los saldos. No se puede deshacer."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}

import { addDays } from 'date-fns';
import { CalendarDays, Check, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildCasheaSchedule,
  CASHEA_INITIAL_PERCENTS,
  CASHEA_INSTALLMENT_OPTIONS,
  CASHEA_LEVELS,
} from '../lib/cashea';
import { formatDateShort, parseDateSafe, todayISO, toISO } from '../lib/finance';
import {
  cn,
  convert,
  formatMoney,
  formatRate,
  getCurrency,
  parseAmount,
  roundTo,
  uid,
} from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { CasheaPurchase } from '../types';
import { AccountIcon, CategoryIcon } from './AccountIcon';
import { CasheaLogo } from './CasheaLogo';
import { CurrencyFlag } from './CurrencyFlag';
import { Money } from './Money';
import { Button } from './ui/Button';
import { Field, Toggle } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

/* ------------------------------- Configurar línea Cashea ------------------------------- */

export function CasheaSettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useApp();
  if (!open || !state) return null;
  return <CasheaSettingsForm onClose={onClose} />;
}

function CasheaSettingsForm({ onClose }: { onClose: () => void }) {
  const { state, updateCasheaSettings, updateSettings, toast } = useApp();
  const cashea = state?.cashea;

  const [level, setLevel] = useState(cashea?.level ?? 'Nivel 1');
  const [limitStr, setLimitStr] = useState(
    cashea?.creditLimit && cashea.creditLimit > 0 ? String(cashea.creditLimit) : '',
  );
  const [showInSidebar, setShowInSidebar] = useState(state?.settings.showCasheaInSidebar !== false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    const parsed = limitStr.trim() === '' ? 0 : parseAmount(limitStr);
    if (limitStr.trim() !== '' && parsed < 0) {
      setError('El monto de tu línea no puede ser negativo.');
      return;
    }
    updateCasheaSettings({
      creditLimit: roundTo(Math.max(0, parsed), 2),
      level,
    });
    updateSettings({ showCasheaInSidebar: showInSidebar });
    toast('Configuración de Cashea guardada.', 'success');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Línea de compra Cashea"
      subtitle="Indica tu nivel, cupo total en USD y si quieres mostrar Cashea en el menú lateral."
      size="sm"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="h-11 flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="h-11 flex-1" onClick={submit}>
            Guardar línea
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface-2 px-3.5 py-2.5">
          <CasheaLogo size="sm" />
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-text">Cashea</div>
            <div className="text-xs font-medium text-muted">
              Control de inicial y cuotas cada 14 días
            </div>
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-bold text-text">Nivel en Cashea</span>
          <div className="grid grid-cols-3 gap-2">
            {CASHEA_LEVELS.map((lvl) => {
              const active = level === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevel(lvl)}
                  className={cn(
                    'focus-ring cursor-pointer rounded-xl border px-3 py-2 text-xs font-extrabold transition-colors',
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-surface-2 text-muted hover:text-text',
                  )}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        <Field
          label="Línea total asignada (USD)"
          hint="Déjalo vacío o en 0 si no quieres controlar el cupo disponible."
        >
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
            <span className="text-sm font-extrabold text-muted">$</span>
            <input
              className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
              placeholder="Ej. 300"
              inputMode="decimal"
              aria-label="Línea total asignada"
              value={limitStr}
              onChange={(e) => setLimitStr(e.target.value)}
            />
            <span className="text-xs font-bold text-faint">USD</span>
          </div>
        </Field>

        <div className="rounded-2xl border border-border bg-surface-2 px-3.5 py-3">
          <Toggle
            checked={showInSidebar}
            onChange={setShowInSidebar}
            label="Mostrar Cashea en la barra lateral"
            description="Si lo ocultas, puedes seguir entrando desde Deudas o Ajustes."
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
  );
}

/* ------------------------------- Crear / editar compra Cashea ------------------------------- */

export function CasheaPurchaseModal({
  open,
  onClose,
  purchase,
}: {
  open: boolean;
  onClose: () => void;
  purchase?: CasheaPurchase | null;
}) {
  const { state } = useApp();
  if (!open || !state) return null;
  return (
    <CasheaPurchaseForm
      key={purchase?.id ?? 'new-cashea'}
      purchase={purchase ?? null}
      onClose={onClose}
    />
  );
}

function CasheaPurchaseForm({
  purchase,
  onClose,
}: {
  purchase: CasheaPurchase | null;
  onClose: () => void;
}) {
  const { state, saveCasheaPurchase, deleteCasheaPurchase, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const enabled = currencies.filter((c) => c.enabled || c.code === purchase?.currency);
  const activeAccounts = appState.accounts.filter((a) => !a.archived);
  const expenseCats = appState.categories.filter((c) => c.type === 'expense');
  const defaultCurrency = currencies.some((c) => c.code === 'USD' && c.enabled)
    ? 'USD'
    : appState.settings.baseCurrency;
  const defaultCat =
    purchase?.categoryId ??
    expenseCats.find((c) => c.id === 'cat-shopping')?.id ??
    expenseCats[0]?.id ??
    '';

  const today = todayISO();
  const initPurchaseDate = purchase?.purchaseDate ?? today;
  const initFirstDue =
    purchase?.installments[0]?.dueDate ??
    toISO(addDays(parseDateSafe(initPurchaseDate) ?? new Date(), 14));

  const [store, setStore] = useState(purchase?.store ?? '');
  const [description, setDescription] = useState(purchase?.description ?? '');
  const [currency, setCurrency] = useState(purchase?.currency ?? defaultCurrency);
  const [totalStr, setTotalStr] = useState(purchase ? String(purchase.totalAmount) : '');
  const [initialStr, setInitialStr] = useState(purchase ? String(purchase.initialAmount) : '');
  const [initialPctPreset, setInitialPctPreset] = useState<number | null>(null);
  const [installmentCount, setInstallmentCount] = useState(purchase?.installmentCount ?? 3);
  const [purchaseDate, setPurchaseDate] = useState(initPurchaseDate);
  const [firstDueDate, setFirstDueDate] = useState(initFirstDue);
  const [customFirstDue, setCustomFirstDue] = useState(Boolean(purchase));
  const [paidCount, setPaidCount] = useState(
    purchase ? purchase.installments.filter((i) => i.paid).length : 0,
  );
  const [initialAccountId, setInitialAccountId] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCat);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalAmount = parseAmount(totalStr);
  const initialAmount = initialStr.trim() === '' ? 0 : parseAmount(initialStr);
  const financed = roundTo(Math.max(0, totalAmount - initialAmount), 2);
  const symbol = getCurrency(currency, currencies).symbol;

  const previewSchedule = useMemo(() => {
    if (!(totalAmount > 0) || financed <= 0) return [];
    return buildCasheaSchedule(totalAmount, initialAmount, installmentCount, purchaseDate, {
      firstDueDate,
      paidCount,
    });
  }, [
    totalAmount,
    initialAmount,
    financed,
    installmentCount,
    purchaseDate,
    firstDueDate,
    paidCount,
  ]);

  const handlePurchaseDateChange = (nextDate: string) => {
    setPurchaseDate(nextDate);
    if (!customFirstDue && nextDate) {
      const d = parseDateSafe(nextDate);
      if (d) setFirstDueDate(toISO(addDays(d, 14)));
    }
  };

  const applyInitialPercent = (pct: number) => {
    setInitialPctPreset(pct);
    if (pct === 0) {
      setInitialStr('0');
      return;
    }
    if (totalAmount > 0) {
      setInitialStr(String(roundTo((totalAmount * pct) / 100, 2)));
    }
  };

  const handleTotalChange = (value: string) => {
    setTotalStr(value);
    if (initialPctPreset !== null) {
      const nextTotal = parseAmount(value);
      if (initialPctPreset === 0) {
        setInitialStr('0');
      } else if (nextTotal > 0) {
        setInitialStr(String(roundTo((nextTotal * initialPctPreset) / 100, 2)));
      }
    }
  };

  const selectedInitAcc = activeAccounts.find((a) => a.id === initialAccountId);
  const convertedInitial =
    selectedInitAcc && initialAmount > 0
      ? roundTo(convert(initialAmount, currency, selectedInitAcc.currency, currencies), 2)
      : 0;

  const submit = () => {
    setError(null);
    if (!store.trim()) {
      setError('Escribe el nombre del comercio o tienda.');
      return;
    }
    if (!(totalAmount > 0)) {
      setError('El monto total de la compra debe ser mayor que cero.');
      return;
    }
    if (initialAmount < 0 || initialAmount >= totalAmount) {
      setError('La inicial debe ser menor que el monto total de la compra.');
      return;
    }
    if (installmentCount < 1 || installmentCount > 24) {
      setError('El número de cuotas debe estar entre 1 y 24.');
      return;
    }
    if (!purchaseDate || !firstDueDate) {
      setError('Selecciona la fecha de compra y de la primera cuota.');
      return;
    }

    let nextInstallments = buildCasheaSchedule(
      totalAmount,
      initialAmount,
      installmentCount,
      purchaseDate,
      { firstDueDate, paidCount },
    );

    // Si estamos editando y la cantidad de cuotas coincide, preservamos IDs y vínculos de pagos previos
    if (purchase && purchase.installments.length === nextInstallments.length) {
      nextInstallments = nextInstallments.map((inst, idx) => {
        const old = purchase.installments[idx];
        return {
          ...inst,
          id: old.id ?? uid(),
          paid: old.paid,
          paidDate: old.paidDate,
          accountId: old.accountId,
          accountAmount: old.accountAmount,
          accountCurrency: old.accountCurrency,
          transactionId: old.transactionId,
          note: old.note,
        };
      });
    }

    saveCasheaPurchase(
      {
        store: store.trim(),
        description: description.trim() || undefined,
        currency,
        totalAmount,
        initialAmount,
        initialPaid: true,
        initialAccountId: !purchase && initialAccountId ? initialAccountId : undefined,
        purchaseDate,
        installmentCount,
        installments: nextInstallments,
        categoryId: categoryId || undefined,
      },
      purchase?.id,
    );
    toast(purchase ? 'Compra de Cashea actualizada.' : 'Compra de Cashea registrada.', 'success');
    onClose();
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={purchase ? 'Editar compra Cashea' : 'Nueva compra en Cashea'}
        subtitle="Calcula tu inicial y programa automáticamente las cuotas cada 14 días."
        size="lg"
        footer={
          <div className="flex items-center gap-2.5">
            {purchase && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar compra"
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
              {purchase ? 'Guardar cambios' : 'Registrar compra'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Comercio o tienda">
            <input
              className="field"
              placeholder="Ej. Nombre de la tienda"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              maxLength={60}
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Descripción (opcional)">
              <input
                className="field"
                placeholder="Ej. Zapatos, mercado, audífonos…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={100}
              />
            </Field>
            <Field label="Categoría de egreso">
              <Select
                aria-label="Categoría de egreso"
                value={categoryId}
                onChange={setCategoryId}
                options={expenseCats.map((c) => ({
                  value: c.id,
                  label: c.name,
                  icon: <CategoryIcon icon={c.emoji} className="size-4" />,
                }))}
              />
            </Field>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Monto total de la compra">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-2 px-3.5 py-1 transition-colors focus-within:border-primary focus-within:bg-surface">
                <span className="text-sm font-extrabold text-muted">{symbol}</span>
                <input
                  className="w-full bg-transparent py-2.5 text-[15px] font-bold text-text outline-none placeholder:font-medium placeholder:text-faint"
                  placeholder="0,00"
                  inputMode="decimal"
                  aria-label="Monto total de la compra"
                  value={totalStr}
                  onChange={(e) => handleTotalChange(e.target.value)}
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

          <div className="rounded-2xl border border-border bg-surface-2/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-text">Pago inicial</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CASHEA_INITIAL_PERCENTS.map((pct) => {
                  const active = initialPctPreset === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyInitialPercent(pct)}
                      className={cn(
                        'focus-ring cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-fg'
                          : 'border-border bg-surface text-primary hover:border-primary/40 hover:bg-primary-soft',
                      )}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Monto inicial">
                <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-1 transition-colors focus-within:border-primary">
                  <span className="text-sm font-extrabold text-muted">{symbol}</span>
                  <input
                    className="w-full bg-transparent py-2 text-sm font-bold text-text outline-none placeholder:text-faint"
                    placeholder="0,00"
                    inputMode="decimal"
                    aria-label="Monto inicial"
                    value={initialStr}
                    onChange={(e) => {
                      setInitialPctPreset(null);
                      setInitialStr(e.target.value);
                    }}
                  />
                </div>
              </Field>
              <div className="flex flex-col justify-center rounded-xl border border-border/70 bg-surface px-3.5 py-2.5">
                <span className="text-[11px] font-bold text-muted uppercase">
                  Saldo financiado en cuotas
                </span>
                <span className="mt-0.5 text-lg font-extrabold text-text tabular-nums">
                  {formatMoney(financed, currency, currencies)}
                </span>
              </div>
            </div>

            {!purchase && activeAccounts.length > 0 && initialAmount > 0 && (
              <Field
                label="¿Descontar la inicial de una cuenta ahora? (opcional)"
                hint={
                  selectedInitAcc
                    ? `Registrará un egreso de ${formatMoney(convertedInitial, selectedInitAcc.currency, currencies)} en "${selectedInitAcc.name}".`
                    : 'Déjalo sin cuenta si solo quieres llevar el control del plan.'
                }
              >
                <Select
                  aria-label="Cuenta para pago inicial"
                  value={initialAccountId}
                  onChange={setInitialAccountId}
                  options={[
                    { value: '', label: 'No afectar cuentas (solo registrar)' },
                    ...activeAccounts.map((a) => ({
                      value: a.id,
                      label: a.name,
                      hint: a.currency,
                      icon: (
                        <AccountIcon icon={a.icon} bankId={a.bankId} color={a.color} size="sm" />
                      ),
                    })),
                  ]}
                />
              </Field>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-text">Cuotas quincenales</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CASHEA_INSTALLMENT_OPTIONS.map((count) => {
                  const active = installmentCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setInstallmentCount(count);
                        setPaidCount((prev) => Math.min(prev, count - 1));
                      }}
                      className={cn(
                        'focus-ring cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-fg'
                          : 'border-border bg-surface-2 text-muted hover:text-text',
                      )}
                    >
                      {count} cuotas
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Fecha de compra">
                <DatePicker
                  aria-label="Fecha de compra"
                  value={purchaseDate}
                  onChange={handlePurchaseDateChange}
                />
              </Field>
              <Field label="Fecha de la 1ra cuota">
                <DatePicker
                  aria-label="Fecha de la primera cuota"
                  value={firstDueDate}
                  onChange={(d) => {
                    setCustomFirstDue(true);
                    setFirstDueDate(d);
                  }}
                />
              </Field>
            </div>

            {!purchase && installmentCount > 1 && (
              <Field
                label="Cuotas ya pagadas anteriormente"
                hint="Útil si ya venías pagando esta compra antes de anotarla en Marea."
              >
                <Select
                  aria-label="Cuotas ya pagadas"
                  value={String(paidCount)}
                  onChange={(v) => setPaidCount(Number(v) || 0)}
                  options={Array.from({ length: installmentCount }, (_, idx) => ({
                    value: String(idx),
                    label:
                      idx === 0
                        ? 'Ninguna (todas pendientes)'
                        : `${idx} cuota${idx === 1 ? '' : 's'} ya pagada${idx === 1 ? '' : 's'}`,
                  }))}
                />
              </Field>
            )}
          </div>

          {previewSchedule.length > 0 && (
            <div className="rounded-2xl border border-border bg-surface-2/60 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-muted">
                <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                <span>Cronograma previsto (cada 14 días)</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-3">
                {previewSchedule.map((inst) => (
                  <div
                    key={inst.number}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs',
                      inst.paid
                        ? 'border-positive/30 bg-positive-soft/60 text-positive'
                        : 'border-border bg-surface text-text',
                    )}
                  >
                    <span className="font-bold">
                      #{inst.number} · {formatDateShort(inst.dueDate)}
                    </span>
                    <span className="font-extrabold tabular-nums">
                      {formatMoney(inst.amount, currency, currencies)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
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

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (purchase) {
            deleteCasheaPurchase(purchase.id);
            toast('Compra de Cashea eliminada.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar compra de Cashea"
        message="Se quitará este plan de cuotas de Cashea. Los movimientos ya registrados en tus cuentas se mantienen."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}

/* ------------------------------- Pagar cuota(s) Cashea ------------------------------- */

export function CasheaPaymentModal({
  open,
  onClose,
  purchase,
  initialInstallmentId,
}: {
  open: boolean;
  onClose: () => void;
  purchase: CasheaPurchase | null;
  initialInstallmentId?: string;
}) {
  const { state } = useApp();
  if (!open || !state || !purchase) return null;
  return (
    <CasheaPaymentForm
      key={`${purchase.id}-${initialInstallmentId ?? 'next'}`}
      purchase={purchase}
      initialInstallmentId={initialInstallmentId}
      onClose={onClose}
    />
  );
}

function CasheaPaymentForm({
  purchase,
  initialInstallmentId,
  onClose,
}: {
  purchase: CasheaPurchase;
  initialInstallmentId?: string;
  onClose: () => void;
}) {
  const { state, payCasheaInstallments, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const activeAccounts = appState.accounts.filter((a) => !a.archived);

  const pendingInstallments = useMemo(
    () =>
      purchase.installments
        .filter((i) => !i.paid)
        .slice()
        .sort((a, b) => a.number - b.number),
    [purchase.installments],
  );

  const defaultId =
    pendingInstallments.find((i) => i.id === initialInstallmentId)?.id ??
    pendingInstallments[0]?.id ??
    '';

  const [selectedIds, setSelectedIds] = useState<string[]>(defaultId ? [defaultId] : []);
  const [accountId, setAccountId] = useState('');
  const [customAccountAmountStr, setCustomAccountAmountStr] = useState('');
  const [paidDate, setPaidDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const totalSelected = roundTo(
    pendingInstallments
      .filter((i) => selectedIds.includes(i.id))
      .reduce((sum, i) => sum + i.amount, 0),
    2,
  );

  const selectedAccount = activeAccounts.find((a) => a.id === accountId);
  const autoAccountAmount =
    selectedAccount && totalSelected > 0
      ? roundTo(convert(totalSelected, purchase.currency, selectedAccount.currency, currencies), 2)
      : 0;

  const toggleInstallment = (id: string) => {
    setError(null);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setCustomAccountAmountStr('');
  };

  const handleAccountChange = (id: string) => {
    setAccountId(id);
    setCustomAccountAmountStr('');
  };

  const submit = () => {
    setError(null);
    if (selectedIds.length === 0) {
      setError('Selecciona al menos una cuota para pagar.');
      return;
    }
    if (!paidDate) {
      setError('Selecciona la fecha del pago.');
      return;
    }
    const customAmount = customAccountAmountStr.trim()
      ? parseAmount(customAccountAmountStr)
      : undefined;
    if (selectedAccount && customAccountAmountStr.trim() && !(customAmount && customAmount > 0)) {
      setError('El monto en la cuenta debe ser mayor que cero.');
      return;
    }

    const ok = payCasheaInstallments(purchase.id, selectedIds, {
      paidDate,
      accountId: accountId || undefined,
      customAccountAmount: customAmount,
      note,
    });
    if (ok) {
      toast(
        selectedIds.length === 1
          ? `Cuota de ${purchase.store} pagada.`
          : `${selectedIds.length} cuotas de ${purchase.store} pagadas.`,
        'success',
      );
      onClose();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Pagar cuota · ${purchase.store}`}
      subtitle="Marca las cuotas que pagaste y descuéntalas de tu cuenta si lo deseas."
      size="md"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="h-11 flex-1" onClick={onClose}>
            Cancelar
          </Button>
          <Button className="h-11 flex-1" onClick={submit}>
            Confirmar pago
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-extrabold tracking-wide text-muted uppercase">
              Cuotas pendientes
            </span>
            {pendingInstallments.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(pendingInstallments.map((i) => i.id));
                  setCustomAccountAmountStr('');
                }}
                className="cursor-pointer rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-extrabold text-primary transition-colors hover:bg-primary-soft"
              >
                Adelantar todas
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {pendingInstallments.map((inst) => {
              const checked = selectedIds.includes(inst.id);
              return (
                <button
                  key={inst.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleInstallment(inst.id)}
                  className={cn(
                    'focus-ring flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                    checked
                      ? 'border-primary bg-primary-soft/60 text-text'
                      : 'border-border bg-surface-2 text-muted hover:text-text',
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-md border',
                        checked
                          ? 'border-primary bg-primary text-primary-fg'
                          : 'border-border bg-surface',
                      )}
                    >
                      {checked && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <div>
                      <div className="text-sm font-extrabold text-text">
                        Cuota {inst.number}/{purchase.installmentCount}
                      </div>
                      <div className="text-xs font-semibold text-muted">
                        Vence {formatDateShort(inst.dueDate)}
                      </div>
                    </div>
                  </div>
                  <Money
                    value={inst.amount}
                    currency={purchase.currency}
                    className="text-sm font-extrabold text-text tabular-nums"
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between rounded-xl bg-surface-2 px-3.5 py-2 text-xs font-bold">
            <span className="text-muted">Total seleccionado</span>
            <Money
              value={totalSelected}
              currency={purchase.currency}
              className="text-sm font-extrabold text-text"
            />
          </div>
        </div>

        <Field
          label="Pagar desde cuenta (opcional)"
          hint={
            selectedAccount
              ? 'Se creará un egreso automático en tu historial de movimientos.'
              : 'Si no eliges cuenta, solo se marca la cuota como pagada en Cashea.'
          }
        >
          <Select
            aria-label="Pagar desde cuenta"
            value={accountId}
            onChange={handleAccountChange}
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

        {selectedAccount && (
          <div className="rounded-2xl border border-info/20 bg-info-soft px-4 py-3 space-y-2">
            {selectedAccount.currency !== purchase.currency && (
              <div className="flex items-center justify-between text-[11.5px] font-bold text-info">
                <span>
                  1 {purchase.currency} ={' '}
                  {formatRate(convert(1, purchase.currency, selectedAccount.currency, currencies))}{' '}
                  {selectedAccount.currency}
                </span>
                <span className="opacity-80">Tasa actual</span>
              </div>
            )}
            <Field label={`Monto a debitar en ${selectedAccount.name}`}>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5">
                <span className="text-sm font-extrabold text-muted">
                  {getCurrency(selectedAccount.currency, currencies).symbol}
                </span>
                <input
                  className="w-full bg-transparent py-1 text-base font-extrabold text-text outline-none"
                  inputMode="decimal"
                  aria-label="Monto a debitar"
                  placeholder={String(autoAccountAmount)}
                  value={customAccountAmountStr}
                  onChange={(e) => setCustomAccountAmountStr(e.target.value)}
                />
                <span className="text-xs font-bold text-faint">{selectedAccount.currency}</span>
              </div>
            </Field>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Fecha de pago">
            <DatePicker aria-label="Fecha de pago" value={paidDate} onChange={setPaidDate} />
          </Field>
          <Field label="Nota (opcional)">
            <input
              className="field"
              placeholder="Ej. Pago móvil BCV"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={90}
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
  );
}

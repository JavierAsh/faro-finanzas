import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { computeWarrantyExpiry, todayISO } from '../lib/finance';
import { cn, getCurrency, parseAmount } from '../lib/utils';
import { useApp } from '../store/AppProvider';
import type { Warranty } from '../types';
import { Button } from './ui/Button';
import { Field } from './ui/Controls';
import { DatePicker } from './ui/DatePicker';
import { ConfirmDialog } from './ui/Feedback';
import { Modal, revealFormError } from './ui/Modal';
import { Select } from './ui/Select';

const WARRANTY_MONTH_PRESETS = [
  { months: 1, label: '1 mes' },
  { months: 3, label: '3 meses' },
  { months: 6, label: '6 meses' },
  { months: 12, label: '1 año' },
  { months: 24, label: '2 años' },
];

export function WarrantyModal({
  open,
  onClose,
  warranty,
}: {
  open: boolean;
  onClose: () => void;
  warranty?: Warranty | null;
}) {
  const { state } = useApp();
  if (!open || !state) return null;
  return (
    <WarrantyForm
      key={warranty?.id ?? 'new-warranty'}
      warranty={warranty ?? null}
      onClose={onClose}
    />
  );
}

function WarrantyForm({ warranty, onClose }: { warranty: Warranty | null; onClose: () => void }) {
  const { state, saveWarranty, deleteWarranty, toast } = useApp();
  const appState = state!;
  const currencies = appState.settings.currencies;
  const enabledCurrencies = currencies.filter((c) => c.enabled || c.code === warranty?.currency);
  const today = todayISO();

  const [product, setProduct] = useState(warranty?.product ?? '');
  const [store, setStore] = useState(warranty?.store ?? '');
  const [purchaseDate, setPurchaseDate] = useState(warranty?.purchaseDate ?? today);
  const [months, setMonths] = useState(warranty?.months ?? 12);
  const [expiresAt, setExpiresAt] = useState(
    warranty?.expiresAt ?? computeWarrantyExpiry(today, 12),
  );
  const [serialOrInvoice, setSerialOrInvoice] = useState(warranty?.serialOrInvoice ?? '');
  const [amountStr, setAmountStr] = useState(warranty?.amount ? String(warranty.amount) : '');
  const [currency, setCurrency] = useState(warranty?.currency ?? appState.settings.baseCurrency);
  const [notes, setNotes] = useState(warranty?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleMonthsPreset = (nextMonths: number) => {
    setMonths(nextMonths);
    setExpiresAt(computeWarrantyExpiry(purchaseDate, nextMonths));
  };

  const handlePurchaseDateChange = (nextDate: string) => {
    setPurchaseDate(nextDate);
    if (months > 0 && nextDate) {
      setExpiresAt(computeWarrantyExpiry(nextDate, months));
    }
  };

  const submit = () => {
    setError(null);
    if (!product.trim()) {
      setError('Escribe el nombre del producto.');
      return;
    }
    if (!purchaseDate || !expiresAt) {
      setError('Selecciona la fecha de compra y de vencimiento.');
      return;
    }
    if (expiresAt < purchaseDate) {
      setError('El vencimiento no puede ser anterior a la fecha de compra.');
      return;
    }
    const parsedAmount = amountStr.trim() ? parseAmount(amountStr) : undefined;
    saveWarranty(
      {
        product: product.trim(),
        store: store.trim() || undefined,
        purchaseDate,
        months,
        expiresAt,
        serialOrInvoice: serialOrInvoice.trim() || undefined,
        amount: parsedAmount && parsedAmount > 0 ? parsedAmount : undefined,
        currency: parsedAmount && parsedAmount > 0 ? currency : undefined,
        notes: notes.trim() || undefined,
        transactionId: warranty?.transactionId,
      },
      warranty?.id,
    );
    toast(warranty ? 'Garantía actualizada.' : 'Garantía registrada.', 'success');
    onClose();
  };

  const symbol = getCurrency(currency, currencies).symbol;

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={warranty ? 'Editar garantía' : 'Nueva garantía de producto'}
        subtitle="Lleva el control de vencimientos, tiendas, facturas y seriales."
        size="md"
        footer={
          <div className="flex items-center gap-2.5">
            {warranty && (
              <Button
                variant="danger-soft"
                size="icon"
                aria-label="Eliminar garantía"
                className="h-11 w-11"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-4.5" />
              </Button>
            )}
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={onClose}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1" onClick={submit}>
              {warranty ? 'Guardar cambios' : 'Guardar garantía'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Producto">
              <input
                className="field"
                placeholder="Ej. Televisor, laptop, nevera…"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                maxLength={80}
              />
            </Field>
            <Field label="Comercio / tienda (opcional)">
              <input
                className="field"
                placeholder="Ej. Multimax, Ivoo…"
                value={store}
                onChange={(e) => setStore(e.target.value)}
                maxLength={60}
              />
            </Field>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-bold text-text">Duración</span>
            <div className="flex flex-wrap gap-1.5">
              {WARRANTY_MONTH_PRESETS.map((p) => {
                const active = months === p.months;
                return (
                  <button
                    key={p.months}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleMonthsPreset(p.months)}
                    className={cn(
                      'focus-ring cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors',
                      active
                        ? 'border-primary bg-primary text-primary-fg'
                        : 'border-border bg-surface-2 text-muted hover:text-text',
                    )}
                  >
                    {p.label}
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
            <Field label="Vence el">
              <DatePicker
                aria-label="Fecha de vencimiento"
                value={expiresAt}
                onChange={(d) => {
                  setMonths(0);
                  setExpiresAt(d);
                }}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Factura o serial (opcional)">
              <input
                className="field"
                placeholder="Ej. FAC-2041 / SN-8812"
                value={serialOrInvoice}
                onChange={(e) => setSerialOrInvoice(e.target.value)}
                maxLength={60}
              />
            </Field>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Field label="Monto (opcional)">
                <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 py-1">
                  <span className="text-xs font-extrabold text-muted">{symbol}</span>
                  <input
                    className="w-full bg-transparent py-2 text-sm font-bold text-text outline-none"
                    inputMode="decimal"
                    placeholder="0,00"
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
                  options={enabledCurrencies.map((c) => ({ value: c.code, label: c.code }))}
                />
              </Field>
            </div>
          </div>

          <Field label="Condiciones o notas (opcional)">
            <input
              className="field"
              placeholder="Ej. Conservar caja y factura original"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={140}
            />
          </Field>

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
          if (warranty) {
            deleteWarranty(warranty.id);
            toast('Garantía eliminada.', 'info');
          }
          setConfirmDelete(false);
          onClose();
        }}
        title="Eliminar garantía"
        message="Esta acción quitará la garantía de tu lista. El egreso asociado se mantiene en tus movimientos."
        confirmLabel="Sí, eliminar"
      />
    </>
  );
}
